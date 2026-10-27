// Server-to-server payment result. Two providers, one endpoint:
//   ?provider=paysera  → verify ss1, decode data, require status=1 (paid)
//   ?provider=mock     → dev only; requires the shared MOCK_SECRET
// On a verified success: mark the order paid + allocate unclaimed codes
// (idempotent). Paysera expects the literal body "OK".
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { markPaidAndAllocate } from '../_shared/orders.ts';
import { verifyPayseraCallback } from '../_shared/paysera.ts';

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const provider = url.searchParams.get('provider');
  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

  try {
    if (provider === 'paysera') {
      const data = url.searchParams.get('data') ?? '';
      const ss1 = url.searchParams.get('ss1') ?? '';
      const signPassword = Deno.env.get('PAYSERA_SIGN_PASSWORD')!;
      const params = await verifyPayseraCallback(data, ss1, signPassword);
      if (!params) return new Response('bad sign', { status: 400 });

      // status: 1 = payment received. (0 = not executed, 2/3 = extra states.)
      if (params.status !== '1') return new Response('OK', { status: 200 });

      const orderId = params.orderid;
      const { data: order } = await supabase.from('orders').select('total_cents').eq('id', orderId).single();
      if (!order) return new Response('unknown order', { status: 400 });
      // Guard against tampered/mismatched amounts.
      if (String(order.total_cents) !== String(params.amount)) {
        return new Response('amount mismatch', { status: 400 });
      }
      await supabase.from('orders').update({ payment_ref: params.payment ?? params.requestid ?? orderId }).eq('id', orderId);
      await markPaidAndAllocate(supabase, orderId);
      // TODO: send confirmation email (Resend/Postmark) once an email sender is configured.
      return new Response('OK', { status: 200 });
    }

    if (provider === 'mock') {
      // Fail closed: mock payments work only when explicitly enabled AND a
      // real secret is configured. An unset/misconfigured env must never let
      // anyone mark an order paid for free.
      const mockSecret = Deno.env.get('MOCK_SECRET') ?? '';
      if (Deno.env.get('ALLOW_MOCK') !== '1' || mockSecret.length < 16) {
        return new Response('mock disabled', { status: 403 });
      }
      const orderId = url.searchParams.get('order') ?? '';
      const secret = url.searchParams.get('secret') ?? '';
      if (secret !== mockSecret) {
        return new Response('bad secret', { status: 403 });
      }
      await supabase.from('orders').update({ payment_ref: `mock_${orderId}` }).eq('id', orderId);
      const res = await markPaidAndAllocate(supabase, orderId);
      return new Response(JSON.stringify({ ok: true, codes: res.codes }), {
        status: 200,
        // ACAO: the mock page runs as inline HTML inside the app's WebView,
        // whose origin varies by platform — real providers call server-to-server.
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }

    return new Response('unknown provider', { status: 400 });
  } catch (e) {
    return new Response(e instanceof Error ? e.message : 'error', { status: 500 });
  }
});
