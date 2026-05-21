# OpenShift Connection Setup Guide

This guide explains how to configure and troubleshoot the OpenShift connection for this application.

## Configuration Methods

The application supports two methods for configuring OpenShift credentials:

### Method 1: Environment Variables (Recommended for Development)

Set these environment variables in your `.env` file:

```env
OPENSHIFT_API_URL=https://api.your-cluster.openshiftapps.com:6443
OPENSHIFT_TOKEN=sha256~YourTokenHere
```

**Note:** These variables are used by the Supabase Edge Function, not the frontend directly.

### Method 2: Database Configuration (Recommended for Production)

Store credentials in the `openshift_config` table in Supabase:

```sql
INSERT INTO openshift_config (key, value) VALUES
  ('OPENSHIFT_API_URL', 'https://api.your-cluster.openshiftapps.com:6443'),
  ('OPENSHIFT_TOKEN', 'sha256~YourTokenHere')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
```

## Getting Your OpenShift Token

1. Log in to your OpenShift cluster:
   ```bash
   oc login https://api.your-cluster.openshiftapps.com:6443
   ```

2. Get your token:
   ```bash
   oc whoami -t
   ```

3. Copy the token (it will start with `sha256~`)

## Troubleshooting

### Error: "OpenShift API credentials not configured"

**Cause:** The proxy function cannot find valid credentials.

**Solution:**
1. Check that your `.env` file contains valid `OPENSHIFT_API_URL` and `OPENSHIFT_TOKEN`
2. Ensure the URL starts with `https://` or `http://`
3. Verify the token is not empty
4. Restart your development server after changing `.env`

### Error: "Authentication failed"

**Cause:** The OpenShift token is invalid or expired.

**Solution:**
1. Generate a new token using `oc whoami -t`
2. Update your `.env` file or database with the new token
3. Tokens from OpenShift sandbox expire after a period of inactivity

### Error: "Access forbidden" (403)

**Cause:** Your OpenShift user doesn't have permission to access the requested resource.

**Solution:**
1. Verify you have the necessary RBAC permissions in OpenShift
2. For sandbox environments, you may have limited access to cluster-wide resources like nodes
3. Try accessing namespace-specific resources instead

### Error: "Network error: Unable to connect"

**Cause:** Cannot reach the Supabase proxy function or OpenShift API.

**Solution:**
1. Check your internet connection
2. Verify the Supabase URL in `.env` is correct
3. Ensure the OpenShift API URL is accessible from your network
4. Check if there are any firewall restrictions

## Architecture

```
Frontend (React)
    ↓
Supabase Edge Function (openshift-proxy)
    ↓
OpenShift API
```

The frontend never directly accesses OpenShift. All requests go through the Supabase Edge Function, which:
- Validates credentials
- Adds authentication headers
- Handles CORS
- Provides detailed error logging

## Testing the Connection

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Navigate to the Dashboard page

3. Check the browser console for any error messages

4. If you see "Connecting to OpenShift cluster...", the app is attempting to connect

5. Successful connection will show cluster statistics (namespaces, pods, nodes)

## Security Notes

- Never commit your `.env` file with real credentials
- The `openshift_config` table has RLS enabled - only service role can access it
- Tokens should be rotated regularly
- Use database configuration for production deployments