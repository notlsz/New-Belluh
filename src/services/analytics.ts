
import { canStore } from '../lib/consent';
import { sendEvent } from '../lib/trackers';
import { hasSession } from '../site/routes';

export const trackEvent = async (eventName: string, properties: object = {}) => {
    if (!canStore('usage')) return;
    sendEvent(eventName, properties as Record<string, unknown>);
    // Events are kept for signed-in people only, so a visitor's browser never loads the database client for them
    if (!hasSession()) return;
    try {
        const { supabase } = await import('../lib/supabaseClient');
        const { data: { session } } = await supabase.auth.getSession();
        // Allow anonymous tracking if needed, but for now stick to authenticated users for quality data
        if (!session?.user) return; 

        // We fire and forget to not block UI
        supabase.from('analytics_events').insert({
            user_id: session.user.id,
            event_name: eventName,
            properties: properties,
        }).then(({ error }) => {
            if (error) console.warn("Analytics write failed:", error.message);
        });
    } catch (error) {
        console.warn("Analytics error:", error);
    }
};

// Landing-page clicks happen before sign-in, so remember which button was used and report it once they're in.
const CTA_KEY = 'belluh_cta';
export const rememberCta = (where: string) => { try { localStorage.setItem(CTA_KEY, JSON.stringify({ where, at: Date.now() })); } catch { /* ignore */ } };
export const flushCta = () => {
    try {
        const raw = localStorage.getItem(CTA_KEY);
        if (!raw) return;
        localStorage.removeItem(CTA_KEY);
        const { where, at } = JSON.parse(raw);
        if (Date.now() - at < 7 * 864e5) trackEvent('landing_cta_signed_in', { where });
    } catch { /* ignore */ }
};
