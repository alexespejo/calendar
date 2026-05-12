# Setup Guide

## 1. GCP Setup

### Enable APIs
1. Go to [console.cloud.google.com](https://console.cloud.google.com) → create project
2. APIs & Services → Library → enable:
   - **Google Calendar API**
   - **People API**

### OAuth Consent Screen
1. APIs & Services → OAuth consent screen → **External**
2. Add scopes: `userinfo.email`, `userinfo.profile`, `calendar.readonly`
3. Add test users: `abespejo@uci.edu`

### OAuth Credentials
1. APIs & Services → Credentials → Create → OAuth 2.0 Client ID → **Web application**
2. Authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://YOUR_APP.vercel.app/api/auth/callback/google`
3. Copy **Client ID** and **Client Secret**

## 2. Firebase Setup

1. [console.firebase.google.com](https://console.firebase.google.com) → create project
2. Build → Firestore Database → Create (production mode)
3. Firestore Security Rules — set to deny all (app uses Admin SDK only):
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if false;
       }
     }
   }
   ```
4. Project Settings → Service Accounts → **Generate new private key** → download JSON
5. Extract `project_id`, `client_email`, `private_key` from the JSON

## 3. Environment Variables

Copy `.env.example` to `.env.local` and fill in:

```bash
cp .env.example .env.local
```

Generate secrets:
```bash
# AUTH_SECRET
openssl rand -base64 32

# TOKEN_ENCRYPTION_KEY
openssl rand -hex 32
```

## 4. Run Locally

```bash
bun dev
```

1. Visit `http://localhost:3000/signin`
2. Sign in with `abespejo@uci.edu`
3. Toggle calendars on at `/admin/calendars`
4. Visit `http://localhost:3000` to see the public view

## 5. Deploy to Vercel

```bash
bun run build   # verify locally first
```

In Vercel project settings:
- **Install Command**: `bun install`
- **Build Command**: `bun run build`
- Add all `.env.local` variables as environment variables
  - Set `AUTH_URL` to `https://YOUR_APP.vercel.app`
  - For `FIREBASE_PRIVATE_KEY`: paste with real newlines (Vercel handles it correctly)

After deploying:
1. Add the production URL to GCP OAuth redirect URIs
2. Re-sign-in at `https://YOUR_APP.vercel.app/signin` to store fresh token in Firestore
