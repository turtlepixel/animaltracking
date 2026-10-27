// POST /delete-account  (no body)
// Auth: caller's JWT (Bearer). Permanently deletes the caller's account: their
// profile, adoptions and settings go with it; orders are kept for accounting
// with the user detached (see prepare_account_deletion in 0011_accounts.sql).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  // Only ever the caller's own account, identified from their JWT.
  const jwt = req.headers.get('Authorization')?.replace('Bearer ', '') ?? '';
  const { data: userData } = await supabase.auth.getUser(jwt);
  const userId = userData?.user?.id ?? null;
  if (!userId) return json({ error: 'not authenticated' }, 401);

  try {
    const { error: prepErr } = await supabase.rpc('prepare_account_deletion', { p_uid: userId });
    if (prepErr) throw new Error(prepErr.message);
    const { error: delErr } = await supabase.auth.admin.deleteUser(userId);
    if (delErr) throw new Error(delErr.message);
    return json({ ok: true });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'error' }, 500);
  }
});
