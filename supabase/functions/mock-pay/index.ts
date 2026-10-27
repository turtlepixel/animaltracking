// DEV-ONLY simulated payment page. Stands in for Paysera's hosted checkout so
// the whole purchase loop is testable with no external account. Shows Pay /
// Cancel; Pay hits payment-callback (mock), then deep-links back into the app.
Deno.serve((req) => {
  // Fail closed: this page embeds MOCK_SECRET, so it must not be served
  // unless mock payments are explicitly enabled with a real secret.
  const secret = Deno.env.get('MOCK_SECRET') ?? '';
  if (Deno.env.get('ALLOW_MOCK') !== '1' || secret.length < 16) {
    return new Response('mock disabled', { status: 403 });
  }
  const url = new URL(req.url);
  const orderId = url.searchParams.get('order') ?? '';
  const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
  const callback = `${SUPABASE_URL}/functions/v1/payment-callback?provider=mock&order=${encodeURIComponent(orderId)}&secret=${encodeURIComponent(secret)}`;

  const html = `<!doctype html><html><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Mock payment</title>
<style>
  body{font-family:system-ui,sans-serif;background:#0f1a17;color:#eaf5f0;display:flex;
    min-height:100vh;margin:0;align-items:center;justify-content:center}
  .card{background:#152420;border:1px solid #2c433c;border-radius:16px;padding:28px;max-width:340px;text-align:center}
  h1{font-size:18px;margin:0 0 6px}.sub{opacity:.6;font-size:13px;margin-bottom:20px}
  button{width:100%;padding:14px;border:0;border-radius:12px;font-size:15px;font-weight:700;margin-top:10px;cursor:pointer}
  .pay{background:#2fbf9f;color:#08201b}.cancel{background:transparent;color:#9fb;border:1px solid #2c433c}
  #msg{margin-top:14px;font-size:13px;opacity:.8}
</style></head><body>
  <div class="card">
    <h1>🧪 Mock payment</h1>
    <div class="sub">Dev only — simulates the Paysera checkout for order<br/>${orderId}</div>
    <button class="pay" onclick="pay()">Pay now</button>
    <button class="cancel" onclick="location.href='wanderwild://shop'">Cancel</button>
    <div id="msg"></div>
  </div>
  <script>
    async function pay(){
      document.getElementById('msg').textContent = 'Processing…';
      try{
        const r = await fetch(${JSON.stringify(callback)});
        const j = await r.json();
        document.getElementById('msg').textContent = j.ok ? 'Paid! Returning to app…' : 'Failed';
        if(j.ok) setTimeout(()=>location.href='wanderwild://order/${orderId}', 800);
      }catch(e){ document.getElementById('msg').textContent = 'Error: '+e; }
    }
  </script>
</body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html' } });
});
