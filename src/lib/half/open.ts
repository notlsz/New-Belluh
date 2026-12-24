// "Take your half", pressed on any page: the camera opens as soon as belluh.com/half is there.
import { go } from '../go';

const NOW = 'belluh_half_now';
export const openHalf = () => { try { sessionStorage.setItem(NOW, '1'); } catch { /* storage off: one more press */ } go('/half'); };
export const wantsHalf = (): boolean => { try { const w = sessionStorage.getItem(NOW) === '1'; sessionStorage.removeItem(NOW); return w; } catch { return false; } };
