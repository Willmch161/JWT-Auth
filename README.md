# Listrik Token App

Simple Node.js + Express app that serves a small frontend and provides JWT auth (access + refresh tokens) with in-memory storage.

Run:

```bash
npm install
npm run dev
```

API runs from `backend` and server listens on port defined in `backend/.env` (default 5000).

Notes:
- No database — data is stored in-memory under `backend/src/data`.
- JWT secrets come from `backend/.env`.