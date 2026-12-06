# SamGPT

Cross-platform two-part scaffold for a communal, SFW cat chatbot.

- `src/`: static Vue SPA, deployable to Firebase Hosting, with Google/guest Firebase Auth.
- `backend/`: FastAPI service with a single-slot GPU semaphore.
- `Caddyfile`: HTTPS reverse proxy for `api.samgpt.online`; point Cloudflare DNS at this host.
- `docker-compose.yml`: Ubuntu server deployment for Caddy + API.

## Firebase setup

Create a Firebase project, enable Authentication → Google and Anonymous, copy `.env.example` to `.env`, and fill in the web app values. Then build and deploy the static client with `npm run build` and `firebase deploy --only hosting`.

## Local development (Windows or Ubuntu)

```sh
npm install
npm run dev
```

In another terminal:

```sh
cd backend
python -m venv .venv
# Windows PowerShell: .venv\\Scripts\\Activate.ps1
# Ubuntu/macOS:       source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

For the real GPU adapter, wire `generate_reply()` to Ollama, llama.cpp, or vLLM. A 3B–7B instruct model in 4-bit quantization is a sensible starting range; confirm GPU VRAM and model license before choosing the exact model.
