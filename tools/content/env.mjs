// Shared loader for the service key in gitignored supabase/.env (same format
// as tools/photos). These tools write to the LIVE database — there's no staging.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(HERE, '../../supabase/.env');

export function serviceClient() {
  if (!existsSync(ENV_PATH)) {
    console.error(
      `Missing ${ENV_PATH}\n\n` +
        'Create it (Dashboard -> Project Settings -> API):\n' +
        '  SUPABASE_URL=https://ylieimszldbvcqvggwoy.supabase.co\n' +
        '  SUPABASE_SERVICE_ROLE_KEY=<service_role key>\n\n' +
        'Gitignored — never commit it.',
    );
    process.exit(1);
  }
  const env = {};
  for (const line of readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) env[m[1]] = m[2].trim();
  }
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('supabase/.env must define SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
}
