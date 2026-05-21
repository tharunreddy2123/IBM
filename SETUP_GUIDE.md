# Setup Guide - Fixing Authentication Issues

## Current Issues Fixed
✅ Updated `.env` file with new Supabase and OpenShift credentials

## Next Steps to Complete Setup

### 1. Login to Supabase CLI
```bash
npx supabase login
```
This will open a browser window. Login with your Supabase account credentials.

### 2. Link Your Project
```bash
npx supabase link --project-ref zhcwtryaajmczizubvon
```

### 3. Set Edge Function Secrets
The edge functions need these environment variables set in Supabase:

```bash
# Set OpenShift credentials
npx supabase secrets set OPENSHIFT_API_URL=https://api.rm3.7wse.p1.openshiftapps.com:6443
npx supabase secrets set OPENSHIFT_TOKEN=sha256~HqgudOGLDSR-_qWvUEDW22AxrB0V2zxCzyP1YC4pE0c

# Set OpenAI API key (get a valid key from https://platform.openai.com/account/api-keys)
npx supabase secrets set OPENAI_API_KEY=your-valid-openai-api-key-here
```

### 4. Deploy Edge Functions
```bash
npx supabase functions deploy ai-assistant
npx supabase functions deploy openshift-proxy
```

### 5. Create Database Table
Run this SQL in your Supabase SQL Editor (https://zhcwtryaajmczizubvon.supabase.co):

```sql
-- Create openshift_config table
CREATE TABLE IF NOT EXISTS openshift_config (
  id BIGSERIAL PRIMARY KEY,
  key TEXT UNIQUE NOT NULL,
  value TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert configuration
INSERT INTO openshift_config (key, value) VALUES
  ('OPENSHIFT_API_URL', 'https://api.rm3.7wse.p1.openshiftapps.com:6443'),
  ('OPENSHIFT_TOKEN', 'sha256~HqgudOGLDSR-_qWvUEDW22AxrB0V2zxCzyP1YC4pE0c'),
  ('OPENAI_API_KEY', 'your-valid-openai-api-key-here')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW();

-- Create ai_conversations table
CREATE TABLE IF NOT EXISTS ai_conversations (
  id BIGSERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  context JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 6. Restart Development Server
```bash
npm run dev
```

## Important Notes

### OpenAI API Key
⚠️ **CRITICAL**: The OpenAI API key in your `.env` file appears to be invalid or revoked. You need to:
1. Go to https://platform.openai.com/account/api-keys
2. Create a new API key
3. Update it in both:
   - `.env` file (line 13)
   - Supabase secrets (step 3 above)
   - Database table (step 5 above)

### Testing the Connection
After completing all steps, test the AI Assistant by:
1. Opening your application
2. Clicking the AI chat button (bottom right)
3. Asking a question like "What is the cluster health status?"

### Troubleshooting

**If you see "Authentication failed":**
- Verify OpenShift token is correct: `oc whoami --show-token`
- Check if token matches in `.env` and Supabase secrets

**If AI Assistant doesn't respond:**
- Verify OpenAI API key is valid
- Check Supabase function logs: `npx supabase functions logs ai-assistant`

**If you see CORS errors:**
- Edge functions are already configured with CORS headers
- Make sure functions are deployed successfully

## Quick Fix Commands

If you've already logged in and linked the project, run these commands in order:

```bash
# 1. Set secrets
npx supabase secrets set OPENSHIFT_API_URL=https://api.rm3.7wse.p1.openshiftapps.com:6443
npx supabase secrets set OPENSHIFT_TOKEN=sha256~HqgudOGLDSR-_qWvUEDW22AxrB0V2zxCzyP1YC4pE0c
npx supabase secrets set OPENAI_API_KEY=your-valid-openai-api-key-here

# 2. Deploy functions
npx supabase functions deploy ai-assistant
npx supabase functions deploy openshift-proxy

# 3. Restart dev server
npm run dev
```

## Summary of Changes Made

1. ✅ Updated `VITE_SUPABASE_URL` from `eokytiddtauvehuwekfk` to `zhcwtryaajmczizubvon`
2. ✅ Updated `VITE_SUPABASE_ANON_KEY` to new publishable key
3. ✅ Updated `OPENSHIFT_TOKEN` to new token
4. ⚠️ **TODO**: Get valid OpenAI API key and update `OPENAI_API_KEY`

## Next Action Required

**You must obtain a valid OpenAI API key** to use the AI Assistant feature. Without it, the AI chat will not work.