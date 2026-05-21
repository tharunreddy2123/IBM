# 🚀 Deploy to Vercel Dashboard - Step by Step

## ✅ Build Status: SUCCESS
Your production build is ready in the `dist` folder!

## 📋 Pre-Deployment Checklist

Before deploying, ensure your code is on GitHub:

### Step 1: Check Git Status
```bash
git status
```

### Step 2: Commit All Changes
```bash
git add .
git commit -m "Ready for Vercel deployment"
```

### Step 3: Push to GitHub
```bash
# If you haven't set up a remote yet:
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git

# Push to GitHub
git push -u origin main
```

## 🌐 Deploy via Vercel Dashboard

### Step 1: Go to Vercel
1. Open your browser and go to: **https://vercel.com**
2. Click **"Sign Up"** or **"Log In"** (use GitHub for easy integration)

### Step 2: Import Your Project
1. Click **"Add New..."** → **"Project"**
2. Click **"Import Git Repository"**
3. Find and select your repository from the list
4. Click **"Import"**

### Step 3: Configure Project
Vercel will auto-detect your Vite project. Verify these settings:

- **Framework Preset**: `Vite` ✅ (auto-detected)
- **Root Directory**: `./` ✅
- **Build Command**: `npm run build` ✅
- **Output Directory**: `dist` ✅
- **Install Command**: `npm install` ✅

### Step 4: Add Environment Variables
Click **"Environment Variables"** and add these **2 variables**:

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | `https://zhcwtryaajmczizubvon.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `sb_publishable_z4idBzDpDCpFIqjIVAKxgg_F3hyio2G` |

**Important:** 
- ✅ Add these to **Production**, **Preview**, and **Development** environments
- ⚠️ Do NOT add `OPENSHIFT_TOKEN` or `OPENAI_API_KEY` here (they're already in Supabase)

### Step 5: Deploy
1. Click **"Deploy"**
2. Wait 2-3 minutes for the build to complete
3. You'll see a success screen with your live URL!

## 🎉 Your App is Live!

After deployment, you'll get a URL like:
```
https://your-project-name.vercel.app
```

### Test Your Deployment
1. **Visit the URL** - Should load the dashboard
2. **Check Dashboard** - Should show OpenShift cluster stats
3. **Test AI Assistant** - Click the blue chat icon (bottom-right)
4. **Open DevTools** - Press F12 and check for errors in Console

## 🔧 Post-Deployment

### If You See Connection Errors:

**Verify Supabase Secrets:**
```bash
npx supabase secrets list
```

Should show:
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

### If Token Expired:

```bash
# Get fresh token
oc whoami -t

# Update Supabase
npx supabase secrets set OPENSHIFT_TOKEN=new-token-here
npx supabase functions deploy openshift-proxy
```

## 🔄 Continuous Deployment

Once set up, Vercel automatically deploys on every push:

```bash
# Make changes
git add .
git commit -m "Update feature"
git push

# Vercel automatically builds and deploys! 🎉
```

## 📊 Monitor Your Deployment

### Vercel Dashboard
- View deployment logs
- Monitor build times
- Check deployment history
- View analytics

### Supabase Logs
```bash
# Monitor Edge Functions
npx supabase functions logs openshift-proxy --follow
npx supabase functions logs ai-assistant --follow
```

## 🎯 Quick Links

- **Vercel Dashboard**: https://vercel.com/dashboard
- **Supabase Dashboard**: https://supabase.com/dashboard
- **Your Deployment**: (will be shown after deployment)

## 💡 Tips

1. **Custom Domain**: Add in Vercel → Settings → Domains
2. **Environment Variables**: Update in Vercel → Settings → Environment Variables
3. **Rollback**: Vercel → Deployments → Click "..." → Promote to Production
4. **Preview Deployments**: Every PR gets a preview URL automatically

## 🆘 Need Help?

- Check [`QUICK_DEPLOY.md`](./QUICK_DEPLOY.md) for detailed instructions
- Review [`DEPLOYMENT_GUIDE.md`](./DEPLOYMENT_GUIDE.md) for troubleshooting
- Check Vercel deployment logs for build errors
- Verify Supabase Edge Function logs for API errors

---

**Ready?** Follow the steps above and your OpenShift monitoring dashboard will be live in 5 minutes! 🚀