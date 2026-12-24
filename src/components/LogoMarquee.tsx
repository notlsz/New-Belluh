// Two rows of real logos sliding past, grey until you point at one: where Belluh's couples are, and what it works with.
import React, { useState } from 'react';
import { useNear } from '../lib/useNear';

/** Edges that fade out */
export const FADE_X = { WebkitMaskImage: 'linear-gradient(to right, transparent, #000 12%, #000 88%, transparent)', maskImage: 'linear-gradient(to right, transparent, #000 12%, #000 88%, transparent)' } as React.CSSProperties;

// Universities get one row and companies the other
const isUniversity = (domain: string) => /\.(edu|ac\.uk|ca|edu\.cn|hku\.hk|ethz\.ch)$/.test(domain);
export type Org = { name: string; domain: string; logo?: string };

// Real logos only (grey until you hover), served from belluh.com so they always load. Never text.
const LogoItem = ({ org, near }: { org: Org; near: boolean }) => {
  const [failed, setFailed] = useState(false);
  if (!org.logo) return null;
  return (
    <img src={org.logo} alt={org.name} title={org.name} loading={near ? 'eager' : 'lazy'} decoding="async" draggable={false} onError={() => setFailed(true)}
      className={`max-h-10 md:max-h-12 max-w-full w-auto h-auto object-contain grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-[filter,opacity] duration-500 select-none ${failed ? 'invisible' : ''}`} />
  );
};


const MarqueeRow = ({ orgs, reverse = false, speed = 60 }: { orgs: Org[]; reverse?: boolean; speed?: number }) => {
  // Two identical halves, so sliding by half loops without a seam; short lists are repeated to fill wide screens
  const shown = orgs.filter(o => o.logo);
  const half = Array.from({ length: Math.max(1, Math.ceil(12 / Math.max(1, shown.length))) }, () => shown).flat();
  // The strip moves, so all of it loads as the reader gets close, before any logo slides in
  const [box, near] = useNear<HTMLDivElement>();
  return (
    <div ref={box} className="relative flex overflow-hidden group" style={FADE_X}>
      <div className={`flex items-center w-max ${reverse ? 'animate-marquee-reverse' : 'animate-marquee'} group-hover:[animation-play-state:paused]`} style={{ animationDuration: `${speed}s`, willChange: 'transform', backfaceVisibility: 'hidden' }}>
        {[...half, ...half].map((org, i) => (
          <div key={i} aria-hidden={i >= half.length ? true : undefined} className="shrink-0 flex items-center justify-center h-16 w-[132px] md:w-[184px] px-4">
            <LogoItem org={org} near={near} />
          </div>
        ))}
      </div>
    </div>
  );
};

const LogoMarquee = ({ title, orgs, note }: { title: string; orgs: Org[]; note: string }) => {
  const schools = orgs.filter(o => isUniversity(o.domain));
  const others = orgs.filter(o => !isUniversity(o.domain));
  return (
    <section className="w-full py-20 md:py-24 relative z-20" aria-label={title}>
      <p className="text-center mb-10 md:mb-12 px-4 text-[16px] md:text-[18px] font-semibold text-slate-900">{title}</p>
      <div className="space-y-6 md:space-y-8">
        {schools.length > 0 && <MarqueeRow orgs={schools} reverse speed={70} />}
        {others.length > 0 && <MarqueeRow orgs={others} speed={schools.length ? 80 : 45} />}
      </div>
      <p className="text-center mt-9 px-4 text-[13px] text-slate-400">{note}</p>
    </section>
  );
};

export default LogoMarquee;
