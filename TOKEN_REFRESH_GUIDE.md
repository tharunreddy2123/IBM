# OpenShift Token Refresh Guide

## Problem
The OpenShift authentication is failing with a 401 error. This typically means your OpenShift token has expired.

## Solution: Get a New OpenShift Token

### Step 1: Log in to OpenShift Web Console
1. Go to your OpenShift cluster web console: https://console-openshift-console.apps.rm3.7wse.p1.openshiftapps.com
2. Log in with your credentials

### Step 2: Get Your Token
1. Click on your username in the top-right corner
2. Select **"Copy login command"**
3. You'll be redirected to a new page - click **"Display Token"**
4. Copy the token that appears (it starts with `sha256~`)

### Step 3: Update the Token in Your Project

#### Option A: Update .env file (Local Development)
1. Open the `.env` file in your project
2. Replace the `OPENSHIFT_TOKEN` value with your new token:
   ```
   OPENSHIFT_TOKEN=sha256~YOUR_NEW_TOKEN_HERE
   ```

#### Option B: Update Supabase Secrets (Production)
Run this command in your terminal (replace with your actual token):
```bash
npx supabase secrets set OPENSHIFT_TOKEN=sha256~YOUR_NEW_TOKEN_HERE
```

Then redeploy the Edge Function:
```bash
npx supabase functions deploy openshift-proxy
```

### Step 4: Verify the Connection
1. Refresh your application in the browser
2. Click the "Retry" button on the error dialog
3. The dashboard should now load successfully

## Important Notes
- OpenShift tokens typically expire after **24 hours**
- You'll need to refresh the token regularly
- For production use, consider using a service account with a longer-lived token

## Alternative: Use Service Account Token (Recommended for Production)

For a more permanent solution, create a service account:

```bash
# Create a service account
oc create serviceaccount aiops-viewer

# Grant view permissions
oc policy add-role-to-user view system:serviceaccount:YOUR_NAMESPACE:aiops-viewer

# Get the service account token
oc serviceaccounts get-token aiops-viewer
```

Then use this token in your configuration - it won't expire like user tokens do.

## Quick Fix Command
After getting your new token, run:
```bash
npx supabase secrets set OPENSHIFT_TOKEN=YOUR_NEW_TOKEN && npx supabase functions deploy openshift-proxy