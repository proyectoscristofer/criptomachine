/// <reference lib="deno.ns" />
// Health check — verifica que la Edge Function responde
Deno.serve(async (req) => {
  if (req.method === 'GET') {
    return new Response(
      JSON.stringify({ status: 'ok', service: 'meta-crypto-machine', time: Date.now() }),
      { headers: { 'Content-Type': 'application/json' } }
    );
  }
  return new Response('Method not allowed', { status: 405 });
});
