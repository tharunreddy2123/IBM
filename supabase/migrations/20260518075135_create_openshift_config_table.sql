/*
  # Create OpenShift Configuration Table

  1. New Tables
    - `openshift_config`
      - `id` (uuid, primary key)
      - `key` (text, unique) - configuration key name
      - `value` (text) - configuration value (encrypted at rest by Supabase)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `openshift_config` table
    - Only service role can read/write (no public access)
    - This table stores sensitive OpenShift API credentials

  3. Important Notes
    - This table stores the OpenShift API URL and token
    - Only the service role (used by edge functions) can access it
    - No authenticated or anonymous user access is permitted
*/

CREATE TABLE IF NOT EXISTS openshift_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE openshift_config ENABLE ROW LEVEL SECURITY;

-- No policies for authenticated or anon users - only service role can access
-- Service role bypasses RLS by default in Supabase

INSERT INTO openshift_config (key, value) VALUES
  ('OPENSHIFT_API_URL', 'https://api.rm3.7wse.p1.openshiftapps.com:6443'),
  ('OPENSHIFT_TOKEN', 'sha256~EWFT7-opkVrrgduytxBFDPnLeZrWi7t5T3PPudRnEgE')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();
