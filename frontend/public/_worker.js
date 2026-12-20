const railway = 'https://mahafort-guide-production.up.railway.app';
const requestHeaders = ['accept', 'authorization', 'content-type'];
const responseHeaders = ['content-type', 'retry-after', 'www-authenticate'];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    const target = new URL(railway);
    target.pathname = url.pathname;
    target.search = url.search;
    const headers = new Headers();
    for (const name of requestHeaders) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    try {
      const upstream = await fetch(target, {
        method: request.method,
        headers,
        body: request.body,
        redirect: 'manual',
      });
      const outputHeaders = new Headers({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' });
      for (const name of responseHeaders) {
        const value = upstream.headers.get(name);
        if (value) outputHeaders.set(name, value);
      }
      return new Response(upstream.body, { status: upstream.status, headers: outputHeaders });
    } catch {
      return Response.json({ message: 'The MahaFort API is temporarily unavailable.' }, {
        status: 502, headers: { 'Cache-Control': 'no-store' },
      });
    }
  },
};
