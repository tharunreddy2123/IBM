# 🚀 Vercel Deployment Guide

## Prerequisites

1. **GitHub Account** - Your code should be in a GitHub repository
2. **Vercel Account** - Sign up at [vercel.com](https://vercel.com) (free)
3. **Supabase Edge Functions** - Already deployed (✅ from DEPLOYMENT_SUCCESS.md)

## Step 1: Prepare Your Repository

Ensure your code is pushed to GitHub:

```bash
# Initialize git if not already done
git init

# Add all files
git add .

# Commit changes
git commit -m "Prepare for Vercel deployment"

# Add remote (replace with your GitHub repo URL)
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git

# Push to GitHub
git push -u origin main
```

## Step 2: Deploy to Vercel

### Option A: Deploy via Vercel Dashboard (Recommended)

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click **"Add New Project"**
3. Import your GitHub repository
4. Vercel will auto-detect Vite configuration
5. Configure environment variables (see Step 3 below)
6. Click **"Deploy"**

### Option B: Deploy via Vercel CLI

```bash
# Install Vercel CLI globally
npm install -g vercel

# Login to Vercel
vercel login

# Deploy (follow the prompts)
vercel

# For production deployment
vercel --prod
```

## Step 3: Configure Environment Variables

In Vercel Dashboard → Your Project → Settings → Environment Variables, add:

### Required Variables:

```
VITE_SUPABASE_URL=https://zhcwtryaajmczizubvon.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_z4idBzDpDCpFIqjIVAKxgg_F3hyio2G
```

### Important Notes:

- ✅ **Frontend variables** (VITE_*) are added to Vercel
- ✅ **Backend variables** (OPENSHIFT_*, OPENAI_API_KEY) are already in Supabase secrets
- ⚠️ Never expose sensitive tokens in frontend environment variables
- ⚠️ Only VITE_ prefixed variables are accessible in the browser

## Step 4: Verify Deployment

After deployment completes:

1. **Visit your deployment URL** (e.g., `https://your-app.vercel.app`)
2. **Check Dashboard page** - Should show cluster statistics
3. **Test AI Assistant** - Click the blue chat icon
4. **Monitor logs** - Check Vercel deployment logs for any errors

## Architecture

```
┌─────────────────────────────────────────┐
│  Vercel (Frontend Hosting)              │
│  - React + Vite Application             │
│  - Static Assets                        │
│  - Environment: VITE_SUPABASE_*         │
└──────────────┬──────────────────────────┘
               │
               ↓ HTTPS Requests
┌──────────────────────────────────────────┐
│  Supabase (Backend Services)             │
│  ├── Edge Function: openshift-proxy      │
│  │   └── Secrets: OPENSHIFT_API_URL,     │
│  │       OPENSHIFT_TOKEN                 │
│  └── Edge Function: ai-assistant         │
│      └── Secret: OPENAI_API_KEY          │
└──────────────┬───────────────────────────┘
               │
               ↓ Authenticated Requests
┌──────────────────────────────────────────┐
│  OpenShift Cluster                       │
│  - API: api.rm3.7wse.p1.openshiftapps.com│
│  - Namespace: tharunreddy-dev            │
└──────────────────────────────────────────┘
```

## Troubleshooting

### Build Fails

```bash
# Test build locally first
npm run build

# Check for TypeScript errors
npm run typecheck

# Check for linting issues
npm run lint
```

### Environment Variables Not Working

- Ensure variables start with `VITE_` for frontend access
- Redeploy after adding/changing environment variables
- Check Vercel deployment logs for missing variables

### OpenShift Connection Issues

```bash
# Verify Supabase secrets are set
npx supabase secrets list

# Check Edge Function logs
npx supabase functions logs openshift-proxy

# Refresh OpenShift token if expired
oc whoami -t
npx supabase secrets set OPENSHIFT_TOKEN=new-token-here
npx supabase functions deploy openshift-proxy
```

### CORS Errors

- All OpenShift requests go through Supabase Edge Functions
- Edge Functions handle CORS automatically
- If issues persist, check Supabase function logs

## Continuous Deployment

Vercel automatically redeploys when you push to GitHub:

```bash
# Make changes
git add .
git commit -m "Update feature"
git push

# Vercel will automatically build and deploy
```

## Custom Domain (Optional)

1. Go to Vercel Dashboard → Your Project → Settings → Domains
2. Add your custom domain
3. Configure DNS records as instructed by Vercel
4. SSL certificate is automatically provisioned

## Monitoring

### Vercel Analytics
- View deployment logs in Vercel Dashboard
- Monitor build times and errors
- Track deployment history

### Supabase Logs
```bash
# Monitor Edge Function logs
npx supabase functions logs openshift-proxy --follow
npx supabase functions logs ai-assistant --follow
```

## Security Checklist

- ✅ `.env` file is in `.gitignore`
- ✅ Sensitive tokens (OpenShift, OpenAI) are in Supabase secrets
- ✅ Only public Supabase keys are in Vercel environment
- ✅ OpenShift API is never directly exposed to frontend
- ✅ All requests are proxied through Supabase Edge Functions

## Cost Estimate

- **Vercel**: Free tier (100GB bandwidth, unlimited deployments)
- **Supabase**: Free tier (500MB database, 2GB bandwidth)
- **OpenShift**: Developer Sandbox (free)
- **OpenAI**: Pay-per-use (AI Assistant feature)

**Total**: $0/month (excluding OpenAI usage)

## Support

If you encounter issues:

1. Check Vercel deployment logs
2. Review Supabase Edge Function logs
3. Verify OpenShift token is valid: `oc whoami -t`
4. Ensure all environment variables are correctly set

---

**Ready to deploy?** Follow the steps above and your OpenShift monitoring dashboard will be live in minutes! 🎉