/** What's printed on a picture for somebody to type in: this site, wherever it's open, so the address always works. Inside the iPhone and
 *  Android apps, and on a developer's machine, the site's own. */
export const addressHere = (path: string): string => { const h = window.location.host.replace(/^www\./, ''); return `${/^(localhost|127\.)/.test(h) || !h.includes('.') ? 'belluh.com' : h}${path}`; };
