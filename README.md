# KHOTWA | خُطوة

Files (all go in the repository ROOT): index.html, style.css, app.js, config.js, schema.sql, README.md

## 1. Supabase (free)
1. Create an account and a project at supabase.com.
2. SQL Editor → paste all of schema.sql → Run (once). Outside Egypt time? First replace both "Africa/Cairo" values, and the one in config.js.
3. Project Settings → API (or API Keys): copy the Project URL and publishable/anon key into config.js. Never use the secret key.
4. Authentication → Sign In / Providers → Email: turn OFF "Confirm email" (see Limits).
5. Authentication → URL Configuration: set Site URL to https://laby12abdo-ctrl.github.io/Khotwa/ and add the same under Redirect URLs.

## 2. Upload to GitHub
1. Unzip khotwa.zip on your device.
2. Open github.com/laby12abdo-ctrl/Khotwa → Add file → Upload files.
3. Select the FILES inside the folder (not the folder, not the zip) → Commit changes. Same names replace old files.
4. Settings → Pages → Source: Deploy from a branch → Branch: main, folder: / (root) → Save.
5. Wait a few minutes. Your public link: https://laby12abdo-ctrl.github.io/Khotwa/

## Still seeing 404?
- The repo's first page must list index.html directly (not inside a folder).
- The name is exactly index.html (not Index.html or index.html.txt).
- The branch chosen in Pages is the one holding the files.
- The repo is Public (needed for free Pages).
- "Khotwa" in the link has a capital K.
- The Actions tab shows a green "pages build and deployment".

## 3. Test checklist
- Sign up, refresh: still logged in.
- Add a task, tick, untick, tick: XP rises by 10 only once.
- Tick a prayer: +10. Untick: removed. Tick again: +10, never more.
- Start study, refresh: timer continues. Pause: it stops.
- XP test: Pause, then in SQL Editor run `update timer set total=3599;`, Start, wait 2 seconds, Pause: +20 XP.
  (Testing only: it changes every user's timer, so do it before inviting people.)
- Try buying without enough XP: button is disabled.
- Log in as a second user: you see none of the first user's tasks, prayers or moods.
- Check a phone, and switch to Arabic in Settings.

## Limits (free tier)
- Supabase pauses a free project after about a week of low activity; restore it from the dashboard.
- Supabase's built-in email only reaches your own team's addresses. So "Forgot password" will NOT work for other people until you add a custom SMTP provider (Authentication → Emails). With "Confirm email" off, sign-up works without it, but emails are not verified.
- XP is calculated in the database, but study time and prayers rely on honesty. Creating and completing many small tasks earns XP each time.
- Weekly study time counts after you press "Finish and save". One uninterrupted run counts up to 4 hours.
- You need an internet connection.
