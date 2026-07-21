# ⚡ Quick Start Guide

Get your WORK CHAIN platform running in under 10 minutes.

## Prerequisites

- [Bun](https://bun.sh) installed (or Node.js 18+)
- Git installed
- A code editor

## Step 1: Install Dependencies (1 minute)

```bash
cd web3-upwork
bun install
```

## Step 2: Configure WalletConnect (3 minutes)

**Why needed?** The platform needs a WalletConnect Project ID to enable wallet connections on mobile.

1. Go to https://cloud.walletconnect.com
2. Sign up (free)
3. Create a new project
4. Copy your Project ID
5. Open `.env` file
6. Replace `your_project_id_here` with your actual Project ID:

```env
VITE_WALLETCONNECT_PROJECT_ID="abc123def456..."
```

**Full guide:** See `WALLETCONNECT_SETUP.md`

## Step 3: Run Development Server (30 seconds)

```bash
bun run dev
```

Open http://localhost:5173

## Step 4: Test Wallet Connection (2 minutes)

1. Click "Connect Wallet" button
2. Select your wallet (MetaMask, Coinbase, etc.)
3. Approve connection
4. ✅ You should see your address connected!

**If it works**: Congrats! The platform is working.

**If it doesn't**: See Troubleshooting section below.

## Step 5: Test Core Features (3 minutes)

### Create a Profile
1. Connected? Good!
2. Navigate to your profile
3. Add display name, bio, skills
4. Save

### Browse Jobs
1. Click "Jobs" in navigation
2. See job listings
3. Filter by tags

### Post a Job
1. Click "Post a Job"
2. Fill in title, description, budget
3. Add tags
4. Submit

### Submit a Proposal
1. Find a job
2. Click "Apply"
3. Write a proposal
4. Submit

## Step 6: Optional - Run Database Migrations (5 minutes)

The new features (organizations, milestones, reviews) require database changes.

### If using Supabase Dashboard:
1. Go to your Supabase project
2. Click "SQL Editor"
3. Open `supabase/migrations/20260721140000_expand_job_types_and_features.sql`
4. Copy the contents
5. Paste into SQL Editor
6. Run the query

### If using Supabase CLI:
```bash
supabase db push
```

---

## 🎉 You're Done!

Your platform is now running with:
- ✅ Wallet connections working for everyone
- ✅ Profile creation
- ✅ Job posting
- ✅ Proposal submissions
- ✅ Modern UI
- ✅ Multi-chain support

---

## 🚨 Troubleshooting

### "Cannot connect wallet"

**Problem:** WalletConnect Project ID not set or invalid

**Solution:**
1. Check `.env` file has `VITE_WALLETCONNECT_PROJECT_ID`
2. Verify Project ID is correct (no spaces or quotes issues)
3. Restart dev server: `Ctrl+C` then `bun run dev`

### "MetaMask not detected"

**Problem:** MetaMask not installed

**Solution:**
1. Install MetaMask browser extension
2. Refresh page
3. Try connecting again

### "Database error"

**Problem:** Supabase connection issue

**Solution:**
1. Check `.env` has correct Supabase credentials
2. Verify Supabase project is not paused
3. Check Supabase dashboard for issues

### "Page won't load"

**Problem:** Port 5173 might be in use

**Solution:**
```bash
# Kill the process using port 5173
# Then restart
bun run dev
```

### Still having issues?

1. Check browser console (F12) for errors
2. Check terminal for error messages
3. Review `WALLETCONNECT_SETUP.md` for detailed help
4. See `UPDATES.md` for comprehensive documentation

---

## 📚 Next Steps

Now that it's running, explore:

1. **Read the docs:**
   - `SUMMARY.md` - Quick overview
   - `UPDATES.md` - Detailed features
   - `ARCHITECTURE.md` - System design
   - `BEFORE_AFTER.md` - What changed

2. **Customize:**
   - Update branding
   - Modify job categories
   - Adjust color scheme
   - Add your logo

3. **Deploy:**
   - See `LAUNCH_CHECKLIST.md`
   - Deploy to Vercel/Cloudflare
   - Set up domain
   - Configure production env vars

4. **Build features:**
   - Smart contracts for escrow
   - Verification flows
   - Messaging system
   - AI matching

---

## 🚀 Quick Commands Reference

```bash
# Development
bun run dev          # Start dev server
bun run build        # Build for production
bun run preview      # Preview production build

# Code Quality
bun run lint         # Run linter
bun run format       # Format code

# Database (if using Supabase CLI)
supabase db push     # Push migrations
supabase db reset    # Reset database
supabase gen types typescript --local > src/integrations/supabase/types.ts
```

---

## 💡 Pro Tips

1. **Development:**
   - Use browser DevTools (F12) to debug
   - Check Network tab for API errors
   - Console tab shows JavaScript errors

2. **Testing:**
   - Test with multiple wallets
   - Try on mobile (scan WalletConnect QR)
   - Test on different browsers

3. **Performance:**
   - `bun run build` before deploying
   - Check bundle size
   - Test on slow connection

4. **Security:**
   - Never commit `.env` file
   - Keep Supabase anon key only (no service key)
   - Test wallet disconnection

---

## 📖 Documentation Map

**Start here:**
- `QUICK_START.md` ← You are here
- `SUMMARY.md` - Overview of changes

**Setup guides:**
- `WALLETCONNECT_SETUP.md` - Detailed WalletConnect setup
- `LAUNCH_CHECKLIST.md` - Pre-launch checklist

**Technical docs:**
- `ARCHITECTURE.md` - System architecture
- `UPDATES.md` - Detailed changelog
- `BEFORE_AFTER.md` - Comparison

**Code reference:**
- `src/lib/extended-types.ts` - TypeScript types
- `src/lib/marketplace.ts` - Database functions
- `supabase/migrations/*.sql` - Database schema

---

## ✅ Success Checklist

After following this guide, you should have:

- [x] Platform running on localhost:5173
- [x] WalletConnect configured
- [x] Wallet connection working
- [x] Can create profile
- [x] Can post jobs
- [x] Can submit proposals
- [x] No console errors

**All checked?** You're ready to customize and deploy! 🚀

---

**Need help?** Check the other documentation files for detailed guides.

**Found a bug?** Check the console and terminal for error messages.

**Want to contribute?** The codebase is clean and well-documented!

---

**Last Updated**: January 2026
