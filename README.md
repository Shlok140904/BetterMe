# BetterMe

A Windows desktop app (`.exe`) built for **Prachi Kadam** and **Shlok Raskar** to manage personal daily goals, cross-country timezones, schedule requests, procrastination tracking, daily thoughts/doodles, and shared finances.

## Features
- **Login System**:
  - Prachi Kadam: `prachi` / `prachi`
  - Shlok Raskar: `shlok` / `shlok`
- **4 Tabs**:
  - **Prachi Kadam** & **Shlok Raskar** (editable only by owner, view-only for partner)
  - **Progress** (weekly & monthly graphs: done in time, rescheduled 1×, rescheduled 2+×, procrastination level)
  - **Finance** (spent in red, saved in green, monthly & yearly totals, previous month viewer, logged-in user's table first, Split Days tiles in AED/INR with auto-settlement & Mark Paid)
- **Cross-Country Timezone Engine**: Automatically converts live current time, ongoing activity, next task, and overdue alerts to each person's chosen country timezone (e.g., UAE vs India).
- **2-Clock 24-Hour Pie Charts**: 1–12 hrs (AM) & 13–24 hrs (PM), grey unplanned, cyan planned with clear borders, green shades completed, red clashes, click-to-complete.
- **Thoughts of the Day**: Daily notepad with freeform text, drawing canvas, full categorized emoji picker, 50+ colorful stickers, and past-date browsing.
- **Call Request, Activity Request (grey-area picker) & SOS**: Persistent unread notifications + full ping-pong Accept / Reschedule / Decline loop + automatic clash detection.
- **Ready for GitHub & Supabase**: Works locally out of the box and supports instant live cloud sync when connected to Supabase.

See **[GITHUB_SUPABASE_GUIDE.md](GITHUB_SUPABASE_GUIDE.md)** for full step-by-step setup instructions.

## Scripts
```powershell
npm.cmd install       # Install dependencies
npm.cmd run dev       # Start web dev server
npm.cmd run build     # Build production web bundle
npm.cmd run dist:exe  # Build standalone Windows BetterMe.exe
```
