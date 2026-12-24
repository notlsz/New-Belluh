// Where Belluh's backend lives, on its own so a public page can call one function without loading the whole client.
// The fallback keeps the site working when the variable isn't set in Cloudflare Pages.
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://ctbsycrlakdanfzbaqmz.supabase.co';
