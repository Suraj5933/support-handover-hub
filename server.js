import express from 'express';
import cookieParser from 'cookie-parser';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// Trust Railway's reverse proxy so HTTPS protocol detection works accurately
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser(process.env.SESSION_SECRET || 'support-handover-secret'));

// Helper to safely trim Railway environment variables
const cleanEnv = (val) => String(val || '').trim();

const AZURE_CLIENT_ID = cleanEnv(process.env.AZURE_CLIENT_ID);
const AZURE_TENANT_ID = cleanEnv(process.env.AZURE_TENANT_ID);
const AZURE_CLIENT_SECRET = cleanEnv(process.env.AZURE_CLIENT_SECRET);
const AZURE_REDIRECT_URI = cleanEnv(process.env.AZURE_REDIRECT_URI);
const TEAMS_CHAT_ID = cleanEnv(process.env.TEAMS_CHAT_ID);
const GEMINI_API_KEY = cleanEnv(process.env.GEMINI_API_KEY);
const PORT = process.env.PORT || 3000;

const SCOPE = 'openid profile email offline_access User.Read ChatMessage.Send';
const SESSION_COOKIE_NAME = 'ms_graph_sid';
const LEGACY_COOKIE_NAME = 'ms_graph_session';
const SESSION_TTL_MS = 7 * 24 * 3600 * 1000;
const SESSIONS_FILE = '/tmp/ms_graph_sessions.json';

// ============================================================================
// SERVER-SIDE SESSION STORE (Fixes 4 KB browser cookie overflow!)
// Stores Microsoft's large access_token & refresh_token strictly on the server,
// while sending only a tiny 64-byte random session ID cookie to the browser.
// ============================================================================

const sessionStore = new Map();

function loadSessionsFromDisk() {
  try {
    if (!fs.existsSync(SESSIONS_FILE)) return;
    const raw = JSON.parse(fs.readFileSync(SESSIONS_FILE, 'utf8'));
    const now = Date.now();
    if (raw && typeof raw === 'object') {
      for (const [sid, sess] of Object.entries(raw)) {
        if (sess && (!sess.session_expires_at || sess.session_expires_at > now)) {
          sessionStore.set(sid, sess);
        }
      }
    }
  } catch (err) {
    console.warn('Could not load cached sessions:', err.message);
  }
}

function saveSessionsToDisk() {
  try {
    const obj = {};
    const now = Date.now();
    for (const [sid, sess] of sessionStore.entries()) {
      if (sess && (!sess.session_expires_at || sess.session_expires_at > now)) {
        obj[sid] = sess;
      } else {
        sessionStore.delete(sid);
      }
    }
    fs.writeFileSync(SESSIONS_FILE, JSON.stringify(obj), { mode: 0o600 });
  } catch (err) {
    console.warn('Could not persist sessions to /tmp:', err.message);
  }
}

loadSessionsFromDisk();

function isHttpsRequest(req) {
  return Boolean(req.secure || String(req.headers['x-forwarded-proto'] || '').includes('https'));
}

function getSessionFromReq(req) {
  const sid = req.cookies?.[SESSION_COOKIE_NAME];
  if (!sid) return { sid: null, session: null, reason: 'no_cookie' };

  const session = sessionStore.get(sid);
  if (!session) return { sid, session: null, reason: 'session_not_found' };

  if (session.session_expires_at && Date.now() > session.session_expires_at) {
    sessionStore.delete(sid);
    saveSessionsToDisk();
    return { sid, session: null, reason: 'session_expired' };
  }

  return { sid, session, reason: null };
}

function normalizeChatId(rawChatId) {
  const raw = String(rawChatId || '').trim();
  if (!raw) return '';
  try {
    // Prevent double-encoding if user pasted %3A / %40 format
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

// 1. Start Microsoft Entra ID OAuth2 Login
app.get('/auth/login', (req, res) => {
  const clientId = cleanEnv(req.query.client_id) || AZURE_CLIENT_ID;
  const tenantId = cleanEnv(req.query.tenant_id) || AZURE_TENANT_ID;
  const redirectUri = cleanEnv(req.query.redirect_uri) || AZURE_REDIRECT_URI;

  if (!clientId || !tenantId || !redirectUri) {
    return res
      .status(400)
      .send('Missing AZURE_CLIENT_ID, AZURE_TENANT_ID, or AZURE_REDIRECT_URI.');
  }

  const authUrl =
    `https://login.microsoftonline.com/${encodeURIComponent(tenantId)}/oauth2/v2.0/authorize` +
    `?client_id=${encodeURIComponent(clientId)}` +
    `&response_type=code` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&response_mode=query` +
    `&scope=${encodeURIComponent(SCOPE)}`;

  res.redirect(authUrl);
});

// 2. OAuth2 Callback — Exchanges Code + Client Secret and stores tokens server-side
app.get('/auth/callback', async (req, res) => {
  const { code, error, error_description } = req.query;
  if (error) {
    return res.redirect(`/?auth_error=${encodeURIComponent(error_description || error)}`);
  }
  if (!code) {
    return res.redirect(`/?auth_error=${encodeURIComponent('Missing authorization code from Microsoft.')}`);
  }
  if (!AZURE_CLIENT_ID || !AZURE_TENANT_ID || !AZURE_CLIENT_SECRET || !AZURE_REDIRECT_URI) {
    return res.redirect(
      `/?auth_error=${encodeURIComponent('Missing AZURE_* environment variables on Railway.')}`
    );
  }

  try {
    const tokenRes = await fetch(
      `https://login.microsoftonline.com/${encodeURIComponent(AZURE_TENANT_ID)}/oauth2/v2.0/token`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: AZURE_CLIENT_ID,
          client_secret: AZURE_CLIENT_SECRET,
          grant_type: 'authorization_code',
          code: String(code),
          redirect_uri: AZURE_REDIRECT_URI,
          scope: SCOPE
        })
      }
    );

    const tokens = await tokenRes.json();
    if (!tokenRes.ok || !tokens.access_token) {
      throw new Error(tokens.error_description || 'Entra ID token exchange failed');
    }

    const meRes = await fetch('https://graph.microsoft.com/v1.0/me', {
      headers: { Authorization: `Bearer ${tokens.access_token}` }
    });
    const me = meRes.ok ? await meRes.json() : {};
    const userEmail = me.mail || me.userPrincipalName || 'Support Agent';

    // Save tokens server-side under a fresh random session ID
    const sid = crypto.randomBytes(32).toString('hex');
    sessionStore.set(sid, {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || '',
      expires_at: Date.now() + Math.max(60, (tokens.expires_in || 3600) - 120) * 1000,
      session_expires_at: Date.now() + SESSION_TTL_MS,
      user: userEmail
    });
    saveSessionsToDisk();

    // Clear old oversized cookie if it exists
    res.clearCookie(LEGACY_COOKIE_NAME, { path: '/' });

    // Send only the tiny 64-byte session ID cookie to the browser
    res.cookie(SESSION_COOKIE_NAME, sid, {
      httpOnly: true,
      secure: isHttpsRequest(req),
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_TTL_MS
    });

    res.redirect(`/?auth=success&user=${encodeURIComponent(userEmail)}`);
  } catch (err) {
    console.error('OAuth callback error:', err.message);
    res.redirect(`/?auth_error=${encodeURIComponent(err.message)}`);
  }
});

// 3. Check Active Microsoft SSO Session
app.get('/api/auth/status', (req, res) => {
  const { session, reason } = getSessionFromReq(req);
  if (!session?.access_token && !session?.refresh_token) {
    return res.json({ authenticated: false, reason });
  }
  res.json({
    authenticated: true,
    user: session.user,
    defaultChatId: normalizeChatId(TEAMS_CHAT_ID)
  });
});

// 4. Sign Out / Clear Server Session
app.post('/api/auth/logout', (req, res) => {
  const sid = req.cookies?.[SESSION_COOKIE_NAME];
  if (sid) {
    sessionStore.delete(sid);
    saveSessionsToDisk();
  }
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.clearCookie(LEGACY_COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

// 5. Send Handover Message to Microsoft Teams Group Chat
app.post('/api/teams/send', async (req, res) => {
  try {
    const { sid, session, reason } = getSessionFromReq(req);
    if (!session || (!session.access_token && !session.refresh_token)) {
      return res.status(401).json({
        error:
          reason === 'session_not_found'
            ? 'Your Microsoft SSO session expired or the server restarted. Please sign in with Microsoft again.'
            : 'Not signed in with Microsoft Entra ID yet.',
        reason,
        loginUrl: '/auth/login'
      });
    }

    let accessToken = session.access_token;

    // Auto-refresh expired token and persist the updated token pair server-side
    if ((!accessToken || Date.now() > session.expires_at) && session.refresh_token) {
      const refreshRes = await fetch(
        `https://login.microsoftonline.com/${encodeURIComponent(AZURE_TENANT_ID)}/oauth2/v2.0/token`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            client_id: AZURE_CLIENT_ID,
            client_secret: AZURE_CLIENT_SECRET,
            grant_type: 'refresh_token',
            refresh_token: session.refresh_token,
            scope: SCOPE
          })
        }
      );
      const refreshed = await refreshRes.json();
      if (refreshRes.ok && refreshed.access_token) {
        accessToken = refreshed.access_token;
        session.access_token = refreshed.access_token;
        if (refreshed.refresh_token) session.refresh_token = refreshed.refresh_token;
        session.expires_at = Date.now() + Math.max(60, (refreshed.expires_in || 3600) - 120) * 1000;
        session.session_expires_at = Date.now() + SESSION_TTL_MS;
        sessionStore.set(sid, session);
        saveSessionsToDisk();
      } else {
        sessionStore.delete(sid);
        saveSessionsToDisk();
        res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
        return res.status(401).json({
          error: refreshed.error_description || 'Microsoft session expired. Please sign in again.',
          loginUrl: '/auth/login'
        });
      }
    }

    const chatId = normalizeChatId(req.body?.chatId || TEAMS_CHAT_ID);
    if (!chatId) {
      return res.status(400).json({ error: 'Missing TEAMS_CHAT_ID.' });
    }

    const graphRes = await fetch(
      `https://graph.microsoft.com/v1.0/chats/${encodeURIComponent(chatId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          body: {
            contentType: 'text',
            content: String(req.body?.message || '')
          }
        })
      }
    );

    if (!graphRes.ok) {
      const errTxt = await graphRes.text();
      console.error('Graph send error:', graphRes.status, errTxt.slice(0, 300));
      return res.status(graphRes.status).json({ error: errTxt });
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('/api/teams/send error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// 6. Optional Gemini AI Handover Summarizer (uses GEMINI_API_KEY env var on Railway)
app.get('/api/ai/status', (_req, res) => {
  res.json({ configured: Boolean(GEMINI_API_KEY) });
});

app.post('/api/ai/summarize', async (req, res) => {
  try {
    if (!GEMINI_API_KEY) {
      return res.status(400).json({ error: 'GEMINI_API_KEY not configured on Railway.' });
    }
    const prompt = String(req.body?.prompt || '').trim();
    if (!prompt) {
      return res.status(400).json({ error: 'Missing prompt.' });
    }

    const models = ['gemini-2.5-flash', 'gemini-2.0-flash'];
    let lastError = 'Gemini API call failed';
    for (const model of models) {
      const aiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          GEMINI_API_KEY
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2 }
          })
        }
      );
      if (aiRes.ok) {
        const data = await aiRes.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return res.json({ text });
      } else {
        lastError = `Gemini HTTP ${aiRes.status}`;
      }
    }
    res.status(502).json({ error: lastError });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Safe BoldDesk Proxy for Browser CORS Avoidance
app.get('/proxy', async (req, res) => {
  try {
    const target = String(req.query.url || '');
    const parsed = new URL(target);
    if (!parsed.hostname.endsWith('imocha.io') && !parsed.hostname.endsWith('bolddesk.com')) {
      return res.status(403).json({ error: 'Target host not allowed' });
    }
    const upstream = await fetch(target, {
      headers: {
        'x-api-key': req.headers['x-api-key'] || '',
        Accept: 'application/json'
      }
    });
    const text = await upstream.text();
    res.status(upstream.status).type('application/json').send(text);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve built React app
app.use(express.static(path.join(__dirname, 'dist')));
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Support Handover Hub listening on port ${PORT}`);
});
