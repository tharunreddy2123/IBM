# 🚀 Quick Deploy to Vercel - Step by Step

## Prerequisites Check ✅

Before deploying, ensure you have:
- [x] GitHub account
- [x] Code pushed to GitHub repository
- [x] Supabase Edge Functions deployed (already done ✅)
- [ ] Vercel account (sign up at vercel.com if needed)

## Deploy in 5 Minutes

### Step 1: Push to GitHub (if not already done)

```bash
# Check if you have a git repository
git status

# If not initialized, run:
git init
git add .
git commit -m "Ready for deployment"

# Add your GitHub repository (replace with your repo URL)
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git branch -M main
git push -u origin main
```

### Step 2: Deploy to Vercel

#### Option A: Via Vercel Dashboard (Easiest)

1. **Go to** [vercel.com](https://vercel.com)
2. **Sign in** with GitHub
3. **Click** "Add New Project"
4. **Import** your GitHub repository
5. **Configure** (Vercel auto-detects Vite):
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
6. **Add Environment Variables**:
   ```
   VITE_SUPABASE_URL=https://zhcwtryaajmczizubvon.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_z4idBzDpDCpFIqjIVAKxgg_F3hyio2G
   ```
7. **Click** "Deploy"
8. **Wait** 2-3 minutes for deployment to complete
9. **Done!** Your app is live at `https://your-app.vercel.app`

#### Option B: Via Vercel CLI (For Advanced Users)

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel

# Follow the prompts:
# - Set up and deploy? Yes
# - Which scope? (select your account)
# - Link to existing project? No
# - What's your project's name? (enter a name)
# - In which directory is your code located? ./
# - Want to override settings? No

# For production deployment
vercel --prod
```

### Step 3: Configure Environment Variables in Vercel

After deployment, add environment variables:

1. Go to your project in Vercel Dashboard
2. Click **Settings** → **Environment Variables**
3. Add these variables:

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | `https://zhcwtryaajmczizubvon.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `sb_publishable_z4idBzDpDCpFIqjIVAKxgg_F3hyio2G` |

4. **Redeploy** (Vercel → Deployments → Click "..." → Redeploy)

### Step 4: Verify Deployment

1. **Visit your deployment URL** (e.g., `https://your-app.vercel.app`)
2. **Check Dashboard** - Should show OpenShift cluster statistics
3. **Test AI Assistant** - Click the blue chat icon (bottom-right)
4. **Check Console** - Open browser DevTools (F12) for any errors

## Troubleshooting

### Build Fails on Vercel

**Check locally first:**
```bash
npm run build
npm run typecheck
```

If local build succeeds but Vercel fails, check:
- Node version compatibility (Vercel uses Node 18 by default)
- Environment variables are set correctly
- No missing dependencies in package.json

### "Cannot connect to OpenShift"

**Verify Supabase secrets:**
```bash
npx supabase secrets list
```

**Should show:**
- `OPENSHIFT_API_URL`
- `OPENSHIFT_TOKEN`
- `OPENAI_API_KEY`

**If missing, set them:**
```bash
npx supabase secrets set OPENSHIFT_API_URL=https://api.rm3.7wse.p1.openshiftapps.com:6443
npx supabase secrets set OPENSHIFT_TOKEN=sha256~gusXumCP4Fmfpyv3nJhZZj1nHKd-FjJ6bZ6DoCV_QrI
npx supabase secrets set OPENAI_API_KEY=your-openai-key
```

**Redeploy Edge Functions:**
```bash
npx supabase functions deploy openshift-proxy
npx supabase functions deploy ai-assistant
```

### Token Expired (401 Error)

**Get fresh token:**
```bash
oc whoami -t
```

**Update Supabase secret:**
```bash
npx supabase secrets set OPENSHIFT_TOKEN=your-new-token
npx supabase functions deploy openshift-proxy
```

### Environment Variables Not Working

- Ensure variables start with `VITE_` for frontend
- Redeploy after adding/changing variables
- Clear browser cache and hard refresh (Ctrl+Shift+R)

## Continuous Deployment

Once set up, Vercel automatically deploys on every push:

```bash
# Make changes
git add .
git commit -m "Update feature"
git push

# Vercel automatically builds and deploys!
```

## Custom Domain (Optional)

1. **Vercel Dashboard** → Your Project → **Settings** → **Domains**
2. **Add Domain** → Enter your domain
3. **Configure DNS** as instructed by Vercel
4. **SSL Certificate** is automatically provisioned

## Monitoring

### View Deployment Logs
- **Vercel Dashboard** → Your Project → **Deployments** → Click on deployment

### View Edge Function Logs
```bash
npx supabase functions logs openshift-proxy --follow
npx supabase functions logs ai-assistant --follow
```

## Cost

- **Vercel Free Tier**: 100GB bandwidth, unlimited deployments
- **Supabase Free Tier**: 500MB database, 2GB bandwidth
- **Total**: $0/month (excluding OpenAI API usage)

## Security Checklist

- ✅ `.env` is in `.gitignore` (never committed)
- ✅ Sensitive tokens are in Supabase secrets (not Vercel)
- ✅ Only public keys (`VITE_*`) are in Vercel
- ✅ OpenShift API is proxied through Supabase Edge Functions

## Next Steps

1. ✅ **Deploy to Vercel** using steps above
2. ✅ **Configure environment variables**
3. ✅ **Test your deployment**
4. 🎉 **Share your live URL!**

## Support

If you encounter issues:
1. Check Vercel deployment logs
2. Review Supabase Edge Function logs
3. Verify OpenShift token: `oc whoami -t`
4. Ensure environment variables are set correctly

---

**Need help?** Check the detailed [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for more information.