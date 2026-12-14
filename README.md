# ✅ Daily Checker

**Who worked today? Tap. Done.**
A tiny phone-first app for tracking which worker was on which project, and what it adds up to.

<p align="center"><img src="docs/demo.gif" width="300" alt="Checking in two workers, opening the calendar and scrolling to the totals"></p>

- 🏗️ **Projects** with workers and optional daily salaries in euros
- 👆 **One tap** to check someone in, today or on any past day
- 📅 **Calendar** showing the whole crew, day by day
- 💶 **Totals** per worker and per project
- 🌍 Español · Українська · English

![Login, day, calendar and totals screens](docs/screens.png)

## Run it

```bash
npm install
cp .env.example .env.local   # set APP_PASSWORD
npm run dev                  # http://localhost:3622
```

No database needed locally.

## Deploy on Vercel

1. Import this repo and set `APP_PASSWORD` to something long.
2. In **Storage**, connect a **Neon** Postgres database (Frankfurt).
3. Redeploy. The tables create themselves.

<sub>Next.js · React · Neon Postgres</sub>
