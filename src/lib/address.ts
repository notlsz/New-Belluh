/** Where links are made from: this site, wherever it's open. The iPhone and Android apps have no address of their own, so theirs is the site's. */
export const webOrigin = (): string => (/^(capacitor|ionic):|^https?:\/\/localhost$/.test(window.location.origin) ? 'https://belluh.com' : window.location.origin);
/** What's printed on a picture for somebody to type in: this site, wherever it's open, so the address always works. Inside the iPhone and
 *  Android apps, and on a developer's machine, the site's own. */
export const addressHere = (path: string): string => { const h = window.location.host.replace(/^www\./, ''); return `${/^(localhost|127\.)/.test(h) || !h.includes('.') ? 'belluh.com' : h}${path}`; };
