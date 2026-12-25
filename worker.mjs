const API_ORIGIN = 'https://netease-music-api-33547.app.workbuddy.host';
const SHARECODE = 'GWKMCVQZNV';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      const target = new URL(url.pathname.slice(4) + url.search, API_ORIGIN);
      target.searchParams.set('sharecode', SHARECODE);
      const headers = new Headers();
      for (const name of ['accept', 'content-type', 'authorization', 'range']) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
      }
      const init = { method: request.method, headers, redirect: 'follow' };
      if (!['GET', 'HEAD'].includes(request.method)) {
        init.body = await request.arrayBuffer();
      }
      const upstream = await fetch(target.toString(), init);
      const responseHeaders = new Headers(upstream.headers);
      responseHeaders.delete('set-cookie');
      responseHeaders.delete('content-encoding');
      responseHeaders.delete('content-length');
      responseHeaders.set('Cache-Control', 'no-store');
      return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
    }
    return env.ASSETS.fetch(request);
  }
};
