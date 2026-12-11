# Support Handover Hub — Railway Deployment

## 1. Push to GitHub
Create a private repository on GitHub (`support-handover-hub`) and push this extracted folder:
```bash
git init
git add .
git commit -m "Initial Support Handover Hub"
git branch -M main
git remote add origin https://github.com/<your-username>/support-handover-hub.git
git push -u origin main
```

## 2. Deploy on Railway
1. Log into https://railway.app with GitHub.
2. Click **New Project** -> **Deploy from GitHub repo** -> select `support-handover-hub`.
3. Open **Settings** -> **Networking** -> click **Generate Domain**.
4. Confirm with IT that your Entra ID Redirect URI matches `https://<your-railway-domain>/auth/callback`.

## 3. Set Environment Variables in Railway (`Variables` tab)
- `AZURE_CLIENT_ID`: Your Entra ID Application (Client) ID
- `AZURE_TENANT_ID`: Your Entra ID Directory (Tenant) ID
- `AZURE_CLIENT_SECRET`: Your Entra ID Client Secret Value
- `AZURE_REDIRECT_URI`: `https://<your-railway-domain>/auth/callback`
- `TEAMS_CHAT_ID`: Your Teams Group Chat ID (`19:...@thread.v2`)
- `SESSION_SECRET`: Any random 32+ character string
