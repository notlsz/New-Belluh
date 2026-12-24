// A crash on one screen shows a way back instead of a blank page, and is recorded so it can be fixed. Its words are here,
// not with the rest, because the crash may be that the words never arrived.
import React from 'react';
import { trackEvent } from '../services/analytics';

const SAY: Record<string, [string, string, string]> = {
  en: ['Something went wrong on this screen.', 'Your journal is safe. Reload to try again.', 'Reload'],
  ja: ['この画面で問題が起きました。', '日記は無事です。再読み込みしてください。', '再読み込み'],
  ko: ['이 화면에 문제가 생겼어요.', '일기는 안전해요. 새로고침해 보세요.', '새로고침'],
  zh: ['这个页面出了点问题。', '你们的日记很安全。请重新加载。', '重新加载'],
  fr: ['Un problème est survenu sur cet écran.', 'Votre journal est intact. Rechargez la page.', 'Recharger'],
  it: ['Qualcosa è andato storto in questa schermata.', 'Il vostro diario è al sicuro. Ricarica la pagina.', 'Ricarica'],
  de: ['Auf dieser Seite ist etwas schiefgelaufen.', 'Euer Tagebuch ist sicher. Bitte neu laden.', 'Neu laden'],
  es: ['Algo ha fallado en esta pantalla.', 'Vuestro diario está a salvo. Recarga la página.', 'Recargar'],
  'es-MX': ['Algo falló en esta pantalla.', 'Su diario está a salvo. Recarga la página.', 'Recargar'],
  pt: ['Algo deu errado nesta tela.', 'O diário de vocês está a salvo. Recarregue a página.', 'Recarregar'],
  'pt-PT': ['Algo correu mal neste ecrã.', 'O vosso diário está a salvo. Recarregue a página.', 'Recarregar'],
};

export class Boundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: any, info: any) {
    trackEvent('render_error', { message: String(error?.message ?? error).slice(0, 300), stack: String(error?.stack ?? '').slice(0, 1200), component: String(info?.componentStack ?? '').slice(0, 1200) });
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const tag = typeof document === 'undefined' ? 'en' : document.documentElement.lang || 'en';
    const [title, body, again] = SAY[tag] ?? SAY[tag.split('-')[0]] ?? SAY.en;
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#fff', fontFamily: 'Inter, system-ui, sans-serif' }}>
        <div style={{ maxWidth: 360, textAlign: 'center' }}>
          <p style={{ fontFamily: 'Merriweather, serif', fontSize: 24, color: '#0f172a', marginBottom: 12 }}>{title}</p>
          <p style={{ color: '#64748b', marginBottom: 24 }}>{body}</p>
          <button onClick={() => window.location.reload()} style={{ height: 48, padding: '0 24px', borderRadius: 999, background: '#0f172a', color: '#fff', fontWeight: 700, border: 0 }}>{again}</button>
        </div>
      </div>
    );
  }
}

/** Anything that crashes in someone's browser is recorded (message and where, never journal text) */
export function recordCrashes(): void {
  window.addEventListener('error', e => { trackEvent('client_error', { message: String(e.message).slice(0, 300), where: `${e.filename}:${e.lineno}:${e.colno}`, stack: String((e as any).error?.stack ?? '').slice(0, 1200) }); });
  window.addEventListener('unhandledrejection', e => { trackEvent('client_error', { message: String((e as any).reason?.message ?? e.reason).slice(0, 300), stack: String((e as any).reason?.stack ?? '').slice(0, 1200) }); });
}
