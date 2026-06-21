# WhatsApp Worker — Deploy (single Docker image: worker + static ngrok)

One file: `Dockerfile`. The container runs the Baileys worker AND an ngrok tunnel
pinned to a reserved static domain — so the public URL never changes and Vercel's
`WA_WORKER_URL` is set ONCE. Session creds live encrypted in Supabase, so the
container is disposable (no volume needed). Manage it all from Docker Desktop.

```
Vercel app --HTTPS--> ngrok static domain --> worker:4001 (same container) --> Supabase + WhatsApp
```

## One-time (ngrok)

1. Free account → claim a static domain: https://dashboard.ngrok.com/domains
   (free plan = 1 domain, e.g. `your-name.ngrok-free.app`)
2. Authtoken: https://dashboard.ngrok.com/get-started/your-authtoken

## Env (`worker/.env`, or type into Docker Desktop run dialog)

```env
NGROK_AUTHTOKEN=<from dashboard>
NGROK_DOMAIN=your-name.ngrok-free.app
WA_WORKER_PORT=4001
WA_WORKER_SECRET=<same value as Vercel>
SUPABASE_URL=https://baomhpzbmyecsggqdmso.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service role key>
WA_SESSION_ENCRYPTION_KEY=<same 64-hex as Vercel>
OPENAI_API_KEY=<optional>
GOOGLE_GENERATIVE_AI_API_KEY=<optional>
LOG_LEVEL=info
```

`WA_WORKER_SECRET` and `WA_SESSION_ENCRYPTION_KEY` MUST match the Vercel values.

## Build + run

```bash
docker build -t wa-worker ./worker
docker run -d --name wa-worker --restart unless-stopped --env-file worker/.env wa-worker
```

Then control from **Docker Desktop > Containers > wa-worker** (start/stop/restart/logs).
Same static URL on every restart.

## Verify

```bash
curl https://your-name.ngrok-free.app/health    # -> {"ok":true,...}
```

## Wire Vercel (once)

`WA_WORKER_URL=https://your-name.ngrok-free.app` → set in Vercel env, redeploy. Never changes again.

## Note

Host machine must stay on (laptop sleep = down). Any Docker host works (laptop, Pi, VM).
