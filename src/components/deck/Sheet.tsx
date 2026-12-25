// A page that comes up over the deck and goes back down: an evening in full, your tickets, a plan's times.
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useUi } from '../../i18n';
import datesUi from '../../i18n/ui/dates';

const Sheet: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; bg?: string; heading?: boolean; /** What's in it brings its own margins */ flush?: boolean; /** Stays in reach while the rest scrolls */ foot?: React.ReactNode; testid?: string }> = ({ title, onClose, children, foot, bg = '#fff', heading = true, flush, testid }) => {
  const D = useUi(datesUi), box = useRef<HTMLDivElement>(null), leave = useRef(onClose); leave.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, was = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; box.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[role="dialog"][data-over]')) { leave.current(); return; }
      if (e.key !== 'Tab' || !box.current) return;
      const all = [...box.current.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href], [tabindex="0"]')].filter(x => !x.hasAttribute('disabled') && x.offsetParent !== null), a = all[0], z = all[all.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z?.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a?.focus(); }
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = was; before?.focus?.(); };
  }, []);
  return createPortal(
    <div data-app className="fixed inset-0 z-[110] bg-slate-900/40 flex items-end md:items-center justify-center md:p-6 animate-fade-in font-sans" onClick={() => leave.current()}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} data-testid={testid} onClick={e => e.stopPropagation()} style={{ background: bg }}
        className="relative w-full md:max-w-[40rem] max-h-[92dvh] md:max-h-[88vh] rounded-t-[2.2rem] md:rounded-[2.2rem] shadow-2xl flex flex-col overflow-hidden animate-slide-up focus:outline-none">
        {heading && <h2 className="pl-6 md:pl-8 pr-16 pt-6 pb-2 font-display text-[1.9rem] md:text-[2.2rem] leading-[1.05] text-slate-900 [text-wrap:balance]">{title}</h2>}
        <button type="button" onClick={onClose} aria-label={D.close} className="absolute top-4 right-3 z-10 w-12 h-12 flex items-center justify-center text-slate-600 hover:text-slate-900"><X size={22} /></button>
        <div className={`overflow-y-auto ${foot ? 'pb-2' : 'pb-[max(1.75rem,env(safe-area-inset-bottom))]'} ${heading ? 'pt-3' : ''} ${flush ? '' : 'px-6 md:px-8'}`}>{children}</div>
        {foot && <div className="px-6 md:px-8 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{foot}</div>}
      </div>
    </div>, document.body);
};
export default Sheet;
