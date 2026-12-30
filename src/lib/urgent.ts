// Something somebody writes here that shouldn't wait for a later day, or for whoever reads it next week: then the line to call comes first (supabase/functions/_shared/safety.ts). Read on this
// phone, told to nobody.
export async function urgent(text: string, country: string): Promise<string | null> { try { const s = await import('../../supabase/functions/_shared/safety'); return s.crisisSignal(text) ? s.crisisLine(country) : null; } catch { return null; } }
