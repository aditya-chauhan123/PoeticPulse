# 🎭 PoeticPulse — Ustaad Edition v4

A multilingual AI Poetry Slam Coach with a **secure split architecture** — the API key never leaves the server.

```
poetic-pulse/
├── backend/       ← Node.js/Express API proxy (holds your secret key)
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── frontend/      ← Pure HTML/CSS/JS (zero secrets)
    └── index.html
```

---

## 🔐 Why This Is Secure

| Old (v3) | New (v4) |
|---|---|
| API key hardcoded in HTML | API key in `.env` on server only |
| Anyone who opens DevTools sees the key | Key is never sent to the browser |
| API called directly from browser | Browser → your backend → Gemini API |
| No rate limiting | 20 requests / 15 min / IP |

---

## 🚀 Setup

### 1. Backend

```bash
cd backend

# Install dependencies
npm install

# Copy the env template and fill in your key
cp .env.example .env
# Edit .env and set: GEMINI_API_KEY=your_actual_key_here

# Start the server
npm start
# → Backend running on http://localhost:4000
```

### 2. Frontend

Open `frontend/index.html` in a browser **or** serve it with any static file server:

```bash
# Simple option — Python
cd frontend
python3 -m http.server 3000

# Or use VS Code Live Server, Nginx, Vercel, Netlify, etc.
```

The frontend is pre-configured to call `http://localhost:4000`. For production, edit this line in `index.html`:

```js
const BACKEND_URL = 'https://api.yoursite.com';
```

---

## 🌐 Production Deployment

### Backend (e.g., Railway / Render / Fly.io)
1. Push the `backend/` folder to your platform
2. Set environment variables: `GEMINI_API_KEY`, `ALLOWED_ORIGIN` (your frontend URL)
3. That's it — no code changes needed

### Frontend (e.g., Vercel / Netlify / GitHub Pages)
1. Upload the `frontend/` folder
2. Update `BACKEND_URL` in `index.html` to point to your deployed backend

---

## ⚙️ Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `GEMINI_API_KEY` | ✅ Yes | — | Your Google Gemini API key |
| `PORT` | No | `4000` | Backend server port |
| `ALLOWED_ORIGIN` | No | `http://localhost:3000` | Allowed CORS origin |

---

## 🛡️ Security Features

- **API key never exposed** to the browser
- **CORS** restricted to your frontend domain only
- **Rate limiting**: 20 req / 15 min / IP (configurable)
- **Input validation**: length limits, type checks on all inputs
- **`.gitignore`** prevents accidental `.env` commits
- **Error sanitization**: internal errors never leak to client
