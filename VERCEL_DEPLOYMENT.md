# Vercel Deployment Guide

## Quick Deploy Steps

### 1. Connect to Vercel
1. Go to [vercel.com](https://vercel.com)
2. Sign in with your GitHub account
3. Click **"Add New Project"**
4. Import the repository: `NEXESMISSION/kestiv3`

### 2. Configure Build Settings
Vercel should automatically detect Next.js. Use these settings:

- **Framework Preset**: Next.js
- **Root Directory**: `./` (root)
- **Build Command**: `npm run build` (auto-detected)
- **Output Directory**: `.next` (auto-detected)
- **Install Command**: `npm install` (auto-detected)

### 3. Environment Variables
Add these environment variables in Vercel project settings:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**To add environment variables:**
1. In Vercel project dashboard → Settings → Environment Variables
2. Add each variable for all environments (Production, Preview, Development)
3. Click "Save"

### 4. Deploy
1. Click **"Deploy"**
2. Wait for build to complete (usually 2-3 minutes)
3. Your app will be live at `https://your-project.vercel.app`

## Post-Deployment Checklist

- [ ] Environment variables are set correctly
- [ ] Supabase database is configured
- [ ] Run database migrations (if needed)
- [ ] Test the deployed application
- [ ] Set up custom domain (optional)

## Database Setup

Make sure to run the SQL migrations in your Supabase project:
- `supabase-schema-updated.sql` (for fresh database)
- OR `migration-add-income-sources-update-expenses.sql` (for existing database)

## Troubleshooting

### Build Fails
- Check that all dependencies are in `package.json`
- Verify environment variables are set
- Check build logs in Vercel dashboard

### App Works Locally But Not on Vercel
- Verify environment variables are set in Vercel (not just `.env.local`)
- Check Supabase RLS policies allow public access (if needed)
- Review Vercel function logs

## Continuous Deployment

Once connected, Vercel will automatically deploy:
- Every push to `main` branch → Production deployment
- Every pull request → Preview deployment

Your app is ready for deployment! 🚀

