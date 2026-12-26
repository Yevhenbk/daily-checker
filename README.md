# ✅ Daily Checker

**Who worked today? Tap. Done.**
A tiny phone-first app for tracking which worker was on which project, and what it adds up to.

<p align="center"><img src="docs/demo.gif" width="300" alt="Checking in two workers, opening the calendar and scrolling to the totals"></p>

- 🏗️ **Projects** with a start date, notes and workers with optional daily salaries in euros
- 👆 **One tap** to check someone in, today or on any past day
- 📅 **Calendar** showing the whole crew, day by day
- 📝 **Day notes** for what happened on site
- 📸 **Photos**: before and after, photos for each day, and a preview picture for every project
- 🏁 **Finish** a project to lock its days (and reopen it if needed)
- 🧾 **Expenses**: scan or upload invoices; supplier, date and total fill themselves in (read on the phone, or by Claude)
- 💶 **Totals** per worker, plus expenses, per project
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
   Optionally set `ANTHROPIC_API_KEY` to have Claude read invoices (more accurate than the built-in reader).
2. In **Storage**, connect a **Neon** Postgres database (Frankfurt).
3. Redeploy. The tables create themselves.

<sub>Next.js · React · Neon Postgres</sub>
