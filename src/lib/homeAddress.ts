import { isNative } from './native/platform';
// Google and the links in emails come back only to addresses Belluh's sign-in accepts: belluh.com, and its home while that
// is being moved (.github/workflows/supabase-deploy.yml adds it). On any other one, like a preview, Google would drop
// people off elsewhere, so only email is offered there.
export const homeAddress = (): boolean => isNative() || /^((www\.)?belluh\.com|belluh\.placetta\.pages\.dev|localhost|127\.0\.0\.1)$/.test(window.location.hostname);
