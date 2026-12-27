/**
 * The address someone asked at, for links in the answer. The server's own can
 * be another one. Only `Host` is believed: it's what brought the request here,
 * while anyone can send an `X-Forwarded-Host`, and some answers are cached.
 */
export function originOf(request: Request) {
  const { protocol, host } = new URL(request.url);
  return `${protocol}//${request.headers.get("host") ?? host}`;
}
