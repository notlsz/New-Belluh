// Which pages may ask the functions that take no sign-in: the site, its preview, the iPhone and Android apps (docs/native-app.md), and a
// developer's own.
const ORIGINS = ['https://belluh.com', 'https://www.belluh.com', 'https://belluh.placetta.pages.dev', 'https://belluh-next.placetta.pages.dev', 'capacitor://localhost', 'https://localhost', 'http://localhost:5173', 'http://localhost:4173'];
const ours = (o: string) => ORIGINS.includes(o) || /^https:\/\/([a-z0-9-]+\.)?belluh\.pages\.dev$/.test(o) || (/^http:\/\/127\.0\.0\.1/.test(Deno.env.get('SUPABASE_URL') ?? '') && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(o));
export const cors = (origin: string | null) => ({ 'Access-Control-Allow-Origin': origin && ours(origin) ? origin : ORIGINS[0], 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'content-type, apikey, authorization, x-client-info', 'Vary': 'Origin' });
