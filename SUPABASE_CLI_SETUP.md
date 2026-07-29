# Supabase CLI Setup Guide - Kitchen Manager

## ✅ Supabase CLI Already Installed

The Supabase CLI (v2.75.0) has been installed on your system via Homebrew.

---

## Step 1: Initialize Supabase Project Locally

```bash
cd /Users/apple/Documents/Dev\ Challenges/kitchen-manager
supabase init
```

This creates a `supabase/` directory with configuration files.

---

## Step 2: Link to Your Supabase Project

Once you've created your Supabase project (skibiriti163@gmail.com):

```bash
supabase link --project-ref YOUR_PROJECT_ID
```

You'll find `YOUR_PROJECT_ID` in:
- Supabase dashboard → Settings → General → Project ID

---

## Step 3: Auto-Deploy All Tables & RLS Policies

The migration file is already created at:
```
supabase/migrations/001_init_kitchen_manager.sql
```

This file includes:
- ✅ 5 tables (food_items, meals, meal_ingredients, consumption_logs, shopping_list)
- ✅ All indexes for performance
- ✅ All 20+ RLS policies for security
- ✅ User permission grants

**Deploy it with:**

```bash
supabase db push
```

This will:
1. Upload the migration to your Supabase project
2. Create all tables
3. Create all RLS policies
4. Enable Row Level Security
5. Set up indexes

---

## Step 4: Get Your API Keys

After deployment, get your keys:

```bash
supabase status
```

This shows:
- Project URL → `NEXT_PUBLIC_SUPABASE_URL`
- Anon Key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Or get them from: https://app.supabase.com → Project → Settings → API

---

## Step 5: Update Environment Variables

Edit `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

---

## Step 6: Test the Setup

```bash
# Restart dev server
npm run dev

# Visit http://localhost:3000
# Create account and test
```

---

## Useful CLI Commands

### View Project Status
```bash
supabase status
```

### Push New Migrations
```bash
supabase db push
```

### Pull Changes from Remote
```bash
supabase db pull
```

### Create a New Migration
```bash
supabase migration new add_new_table
```

### View Logs
```bash
supabase functions list
```

### Test Locally (No DB needed)
```bash
supabase start
supabase stop
```

---

## What's Included in the Migration

### Tables Created:
1. **food_items** - Track inventory with expiration dates
2. **meals** - Define recipes/meals
3. **meal_ingredients** - Link ingredients to meals
4. **consumption_logs** - Record when meals are eaten
5. **shopping_list** - Track items to buy

### RLS Policies (20 total):
- 4 policies per table (SELECT, INSERT, UPDATE, DELETE)
- Cross-table ownership verification for meal_ingredients
- Full security: users only see their own data

### Indexes (11 total):
- User ownership indexes for fast lookups
- Expiration date index for reminders
- Priority index for shopping list sorting

---

## Troubleshooting

### "Project not linked"
```bash
supabase link --project-ref YOUR_PROJECT_ID
```

### "Authentication failed"
1. Login to CLI: `supabase login`
2. Get token from: https://app.supabase.com/account/tokens
3. Enter when prompted

### "Migration failed"
- Check Supabase dashboard for errors
- Ensure project is fully initialized
- Try: `supabase db pull` first

### "RLS policies not working"
- Verify migration ran without errors
- Check: Supabase → Settings → RLS (should show policies)
- Make sure email auth is enabled

---

## Quick Setup Checklist

- [ ] Run `supabase init`
- [ ] Run `supabase login`
- [ ] Run `supabase link --project-ref YOUR_PROJECT_ID`
- [ ] Run `supabase db push`
- [ ] Copy API keys from `supabase status`
- [ ] Update `.env.local`
- [ ] Run `npm run dev`
- [ ] Test at http://localhost:3000

---

## More Information

- Supabase CLI Docs: https://supabase.com/docs/guides/cli
- Migrations Guide: https://supabase.com/docs/guides/migrations
- RLS Guide: https://supabase.com/docs/guides/auth/row-level-security

---

**Status:** ✅ CLI Installed & Migration File Ready

Next: Follow steps 1-6 above to deploy!

Last Updated: February 12, 2026
