// Keep the local preview and static host rules identical.
export const headers = {
  "X-Content-Type-Options": "nosniff",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self'; connect-src 'self' https://ixdedhrjwacbongfeqtx.supabase.co; img-src 'self' data: blob:; style-src 'self'; style-src-attr 'none'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "Cache-Control": "public, max-age=0, must-revalidate",
};
