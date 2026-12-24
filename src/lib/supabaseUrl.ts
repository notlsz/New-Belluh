// Where Belluh's backend lives, on its own so a public page can call one function without loading the whole client.
// The fallback keeps the site working when the variable isn't set in Cloudflare Pages.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ctbsycrlakdanfzbaqmz.supabase.co';
// The environment's key if there is one, otherwise the project's own, so the app never crashes on boot. It's the public
// one every browser gets. The publishable key (sb_publishable_...) first, so the legacy anon key can be retired.
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN0YnN5Y3JsYWtkYW5memJhcW16Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDM0NzI4NDAsImV4cCI6MjA1OTA0ODg0MH0.N7XQO1gdNuSglB1FFC938ii6gjh5Baku9cOsl0BQ4q8';
