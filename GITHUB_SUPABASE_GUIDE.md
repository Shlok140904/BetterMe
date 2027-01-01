# BetterMe — Step-by-Step GitHub & Supabase Setup Guide

Welcome! This guide walks you through **every single step** (even if you have never used GitHub or Supabase before) so **Shlok** (UAE) and **Prachi** (India) can see and sync all BetterMe data together in real time.

---

## Part 1: Set Up Supabase (Free Cloud Database)

Supabase is the free online database that lets both of your computers stay in sync automatically.

### Step 1: Create a free Supabase account
1. Open your browser and go to **https://supabase.com**
2. Click **Start your project** → sign up with GitHub (or your email).

### Step 2: Create a new BetterMe project
1. Once logged in, click **New Project**.
2. Choose your **Organization** (leave the default).
3. Fill in:
   - **Name**: `BetterMe`
   - **Database Password**: pick a strong password and save it somewhere safe.
   - **Region**: choose the closest one (for example, `Mumbai (ap-south-1)` or `Singapore`).
   - **Pricing Plan**: **Free**
4. Click **Create new project** and wait about 1–2 minutes until it finishes setting up.

### Step 3: Create the BetterMe database tables
1. On the left sidebar of Supabase, click **SQL Editor**.
2. Click **New query**.
3. Open the file `D:\BetterMe\supabase\schema.sql` using Notepad (or VS Code), select **everything** (`Ctrl + A`), and copy it (`Ctrl + C`).
4. Paste it (`Ctrl + V`) into the Supabase SQL Editor box.
5. Click the green **Run** button (or press `Ctrl + Enter`).
6. You should see **"Success. No rows returned"** — that means all 6 tables (`profiles`, `tasks`, `thoughts`, `notifications`, `finance_entries`, `split_days`) and live Realtime sync are ready!

### Step 4: Copy your Project URL and Anon Public Key
1. On the left sidebar of Supabase, click **Project Settings** (gear icon at the bottom).
2. Click **API** (or **Data API** / **API Keys**).
3. Copy these two values:
   - **Project URL** (looks like `https://abcdefghijklm.supabase.co`)
   - **anon public** key (a long string starting with `eyJ...`)

> **Keep these two values private!** Share them only with Prachi so nobody else can access your BetterMe database.

### Step 5: Connect BetterMe `.exe` to Supabase
1. Open `D:\BetterMe\BetterMe.exe` and log in (`shlok`/`shlok` or `prachi`/`prachi`).
2. Look at the top-right bar and click the pill that says **Local**.
3. Paste your **Supabase Project URL** and **Supabase Anon Key**.
4. Click **Save & Connect**.
5. The top-right pill turns **green ("Synced")**!
6. If you already added tasks/expenses before connecting, click **Upload Local Data to Cloud** once so your existing data is copied into Supabase.
7. Give Prachi the same `BetterMe.exe` file + the exact same **Project URL** and **Anon Key** — once she enters them in her **Local** pill, you two will see each other's schedules, requests, SOS alerts, progress, thoughts, and finances **live in real time**!

---

## Part 2: Upload the BetterMe Code to GitHub

GitHub stores a safe backup of your BetterMe source code so you never lose it and can rebuild or update it anytime.

### Step 1: Create a free GitHub account
1. Go to **https://github.com**
2. Click **Sign up** and create your account (remember your username and email).

### Step 2: Create a NEW **Private** repository
1. Log in to GitHub and click the **`+`** icon at the top right → **New repository**.
2. Fill in:
   - **Repository name**: `BetterMe`
   - **Visibility**: choose **Private** (recommended so your personal app stays private!)
   - Do **NOT** check "Add a README file" (we already have one).
3. Click **Create repository**.
4. Keep that page open — GitHub will show you a repository URL like:
   `https://github.com/YOUR-USERNAME/BetterMe.git`

### Step 3: Upload `D:\BetterMe` using PowerShell (or GitHub Desktop)

#### Option A — Using Command Line (Git is already installed on your PC!)
Open PowerShell, and run these commands one by one:

```powershell
cd D:\BetterMe
git init
git add .
git commit -m "Initial BetterMe app commit"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/BetterMe.git
git push -u origin main
```

- Replace `YOUR-USERNAME` with your actual GitHub username.
- A small browser/GitHub window will pop up asking you to sign in — click **Authorize** and the upload will finish!
- Don't worry: the `.gitignore` file automatically skips huge temporary folders (`node_modules`, `dist`, `release`, `BetterMe.exe`) and skips any private `supabase-config.json` keys so your repository stays clean and safe!

#### Option B — Easier Visual Way (No Commands!)
1. Download **GitHub Desktop** from **https://desktop.github.com**.
2. Install it and sign in with your GitHub account.
3. Click **File → Add local repository** → choose `D:\BetterMe`.
4. Click **Create a repository** if prompted (Name: `BetterMe`, keep Private), then click **Publish repository**!

---

## Part 3: How to Rebuild `BetterMe.exe` Anytime After Making Changes

If you ever update code inside `D:\BetterMe`, open PowerShell inside `D:\BetterMe` and run:

```powershell
npm.cmd install
npm.cmd run dist:exe
```

Your fresh Windows executable will be built at `D:\BetterMe\release\BetterMe.exe` — you can copy it straight to `D:\BetterMe\BetterMe.exe`!

---

## Quick Troubleshooting

- **Supabase says "Connection failed"**: Double-check you copied the **entire** `anon public` key (no extra spaces) and that you clicked **Run** on `supabase/schema.sql`.
- **Two computers not seeing changes right away**: Check both show green **Synced** in the top-right bar, and refresh/re-login if your internet briefly disconnected.
- **Wrong country time shown**: Each person should click their location pill (e.g., `Dubai, UAE` or `Mumbai, India`) inside their own tab and confirm their timezone (`Asia/Dubai` for UAE, `Asia/Kolkata` for India).
