import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser(process.env.SESSION_SECRET || 'support-handover-secret'));

const {
  AZURE_CLIENT_ID,
  AZURE_TENANT_ID,
  AZURE_CLIENT_SECRET,
  AZURE_REDIRECT_URI,
  TEAMS_CHAT_ID,
  GEMINI_API_KEY,
  PORT = 3000
} = process.env;

const SCOPE = 'openid profile email offline_access User.Read ChatMessage.Send';

// 1. Start Microsoft Entra ID OAuth2 Login
app.get('/auth/login', (req, res) => {
  const clientId = req.query.client_id || AZURE_CLIENT_ID;
  const tenantId = req.query.tenant_id || AZURE_TENANT_ID;
  const redirectUri = req.query.redirect_uri || AZURE_REDIRECT_URI;

  if (!clientId || !tenantId || !redirectUri) {
    return res.status(400).send('Missing AZURE_CLIENT_ID, AZURE_TENANT_ID, or AZURE_REDIRECT_URI.');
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

// 2. OAuth2 Callback — Exchanges Code + Client Secret for Tokens
app.get('/auth/callback', async (req, res) => {
  const { code, error, error_description } = req.query;
  if (error) {
    return res.redirect(`/?auth_error=${encodeURIComponent(error_description || error)}`);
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

    res.cookie(
      'ms_graph_session',
      JSON.stringify({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_at: Date.now() + (tokens.expires_in - 120) * 1000,
        user: userEmail
      }),
      {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        maxAge: 7 * 24 * 3600 * 1000
      }
    );

    res.redirect(`/?auth=success&user=${encodeURIComponent(userEmail)}`);
  } catch (err) {
    res.redirect(`/?auth_error=${encodeURIComponent(err.message)}`);
  }
});

// 3. Check Active Microsoft SSO Session
app.get('/api/auth/status', (req, res) => {
  try {
    const session = JSON.parse(req.cookies.ms_graph_session || 'null');
    if (!session?.access_token) return res.json({ authenticated: false });
    res.json({
      authenticated: true,
      user: session.user,
      defaultChatId: TEAMS_CHAT_ID || ''
    });
  } catch {
    res.json({ authenticated: false });
  }
});

// 4. Send Handover Message to Microsoft Teams Group Chat
app.post('/api/teams/send', async (req, res) => {
  try {
    const session = JSON.parse(req.cookies.ms_graph_session || 'null');
    if (!session?.access_token) {
      return res.status(401).json({
        error: 'Not signed in with Microsoft Entra ID yet.',
        loginUrl: '/auth/login'
      });
    }

    let accessToken = session.access_token;

    if (Date.now() > session.expires_at && session.refresh_token) {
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
      if (refreshed.access_token) {
        accessToken = refreshed.access_token;
      }
    }

    const chatId = req.body.chatId || TEAMS_CHAT_ID;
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
            content: req.body.message
          }
        })
      }
    );

    if (!graphRes.ok) {
      const errTxt = await graphRes.text();
      return res.status(graphRes.status).json({ error: errTxt });
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Optional Gemini AI Handover Summarizer (uses GEMINI_API_KEY env var on Railway)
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

// 6. Safe BoldDesk Proxy for Browser CORS Avoidance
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
