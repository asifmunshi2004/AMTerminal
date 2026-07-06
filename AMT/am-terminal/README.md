# AM Terminal

A private, Bloomberg-terminal-style feed for the WhatsApp and Gmail messages that actually matter to you.
Set priority rules (phone numbers, contacts, WhatsApp groups, email addresses/domains) and watch matching
messages hit a live, scrolling ticker and feed.

## How it's structured (and why)

This is two separate deployments, not one, because of a hard platform constraint:

| Piece | What it does | Where it runs | Why |
|---|---|---|---|
| `listener/` | Stays logged into WhatsApp Web + polls Gmail, checks messages against your rules, writes matches to the database | **Railway** (or any always-on host) | Vercel functions are stateless and short-lived — they can't hold a WhatsApp Web session open or run a background poll loop |
| `dashboard/` | The web UI: live feed, ticker tape, priority-rule manager | **Vercel** | Perfect fit — it just reads from the database and renders |
| Database | Stores messages + rules, pushes live updates to the dashboard | **Supabase** (free tier) | Postgres + built-in realtime, works well with both Railway and Vercel |

```
WhatsApp Web  ─┐
               ├─► listener (Railway) ─► Supabase (Postgres + Realtime) ─► dashboard (Vercel) ─► you
Gmail API     ─┘
```

## 1. Set up Supabase (5 min)

1. Create a free project at [supabase.com](https://supabase.com).
2. Go to **SQL Editor** → paste in the contents of `supabase/schema.sql` → run it.
3. Go to **Project Settings → API** and note down:
   - `Project URL`
   - `anon` `public` key
   - `service_role` key (keep this one secret)

## 2. Set up Gmail API access (10 min)

1. Go to [console.cloud.google.com](https://console.cloud.google.com) → create a project (or reuse one).
2. **APIs & Services → Library** → enable the **Gmail API**.
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**
   - Application type: **Desktop app**
   - Copy the Client ID and Client Secret.
4. **APIs & Services → OAuth consent screen**: add the Gmail account you want to monitor as a test user (unless your app is published).
5. On your own machine:
   ```bash
   cd listener
   npm install
   export GMAIL_CLIENT_ID=xxxx
   export GMAIL_CLIENT_SECRET=xxxx
   npm run get-gmail-token
   ```
6. Open the printed URL, approve access with the Gmail account you want to monitor, paste the code back in.
   You'll get a `GMAIL_REFRESH_TOKEN` — save it for step 3.

## 3. Deploy the listener to Railway

1. Push this repo to GitHub.
2. In [Railway](https://railway.app): **New Project → Deploy from GitHub repo** → pick this repo → set the **root directory to `listener`** (Railway will detect the `Dockerfile` automatically).
3. Add a **Volume** mounted at `/app/session-data` so your WhatsApp login survives restarts/redeploys.
4. Set these environment variables on the Railway service (see `listener/.env.example`):
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`
5. Deploy. Once it's up, open the Railway-provided public URL and visit `/qr` — scan the QR code with
   **WhatsApp → Settings → Linked Devices → Link a Device**. Your phone needs to stay connected to the
   internet (WhatsApp Web relies on your phone as the source of truth), but it doesn't need to be near this server.
6. Visit `/health` any time to confirm the WhatsApp connection status.

## 4. Deploy the dashboard to Vercel

1. In [Vercel](https://vercel.com): **New Project** → import this repo → set the **root directory to `dashboard`**.
2. Add these environment variables (see `dashboard/.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (used only server-side, in API routes)
   - `DASHBOARD_PASSCODE` — pick a long, random string. This is the only thing standing between the
     public internet and your private messages, so don't skip it and don't reuse a password from elsewhere.
3. Deploy. Visit the Vercel URL, enter your passcode, and you should see the (empty, at first) live feed.

## 5. Set your priority rules

On the dashboard, click **Manage priorities** and add rules:
- **Phone number** → flags any WhatsApp message from that number
- **WhatsApp group name** → flags any message in that group
- **Email address** / **Email domain** → flags mail from that sender or that whole company
- **Contact name** → matches on the display name across both platforms

New rules take effect within `RULES_REFRESH_INTERVAL_MS` (default 60s) on the listener — no redeploy needed.

## Notes, limits, and things to know before relying on this

- **This is a personal project, not a compliance-grade system.** WhatsApp's terms of service don't
  officially support third-party clients like `whatsapp-web.js`; it works by automating WhatsApp Web,
  which can occasionally break when WhatsApp changes something, and in rare cases accounts using
  unofficial clients have been temporarily restricted. Use a number you're comfortable taking that risk with.
- **Gmail polling, not push.** The listener checks for new mail every `GMAIL_POLL_INTERVAL_MS` (default
  30s) rather than getting instant push notifications — a few seconds of latency, not true real-time.
  True push (Gmail's `watch()` + Pub/Sub) is possible but needs a publicly reachable webhook and more
  Google Cloud setup; ask if you want that upgrade.
- **Message bodies are stored in Supabase.** Anyone with your `DASHBOARD_PASSCODE` or Supabase credentials
  can read them. Keep both secret, and consider Supabase's built-in data retention / row deletion if you
  want messages to auto-expire.
- **Your phone must stay online** for the WhatsApp side to keep working — WhatsApp Web mirrors your phone's
  connection.

## Local development

```bash
# Listener
cd listener && cp .env.example .env   # fill in values
npm install && npm start

# Dashboard
cd dashboard && cp .env.example .env.local   # fill in values
npm install && npm run dev
```
