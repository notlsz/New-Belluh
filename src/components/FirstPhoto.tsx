// The first photo anyone sees: two people at a bar, on the home page and on an invitation. A tiny blurred copy comes
// inside the page itself, so the two of them are there the moment it opens, and the photo sharpens over it.
// `className` says where to crop: every object-[...] needs its bg-[position:...] twin, so the two line up. Goes in a box
// with overflow hidden. It comes in three widths, and `sizes` is how wide the whole photo is drawn, crop included, so a sharp
// screen gets a sharp photo; scripts/prerender.mjs asks for it ahead with the same words.
import React from 'react';

const BLUR = 'data:image/webp;base64,UklGRnQBAABXRUJQVlA4IGgBAADwBwCdASocACMAPrFMm0qnJCIhqqwA4BYJYwC98UEj2/mCh9aohyJIKkMbaE56NzaLYHGfiZz6MBK6kfrRP0kaQe+QMNEX9AAA/v5tvNIMeCXwn3+IMFmf5LcNqJlHHWSYtIqHY4+cKcPzgTp+LI+23e6zNq5+7p2pvYJjEycVXyWgH1BK/oUbu46fz4+FV+vRhyS8Nw6EK1XauvAvwva3nbd0FzuPViqkjADm4A3KGBw4pLKP0sVnVYJfntlGhyCBY8+CmHjjClT2fA1nSv81icrMYG8SSVsjy5+La6TWXgXuVFIxg+uz6pYkIymTsjhFpQARamRMpBDtgsGYhD7v42lCfNdjN+OYdYH1FlCT3h7vgw0RwYrbIokLv7veeC7nt3W5p7hU3nTm/96gp+lepP/rn2AcMtIGg9Xw6Rl/SiFifMvO76GEmMx9onanaO1ltSCdW1rECMyQjlqKAoAvNX4u/8mKkAA=';

const set = (type: string) => ['first-date', 'first-date-1392', 'first-date-1856'].map((f, i) => `/milestones/${f}.${type} ${[928, 1392, 1856][i]}w`).join(', ');

const FirstPhoto: React.FC<{ className: string; sizes?: string }> = ({ className, sizes = '(min-width: 1024px) 28rem, 94vw' }) => (
  <>
    <span aria-hidden="true" className={`absolute inset-0 bg-cover blur-md scale-105 ${className}`} style={{ backgroundImage: `url(${BLUR})` }} />
    <picture>
      <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
      <img src="/milestones/first-date.webp" srcSet={set('webp')} sizes={sizes} alt="" {...{ fetchpriority: 'high' }} className={`relative w-full h-full object-cover ${className}`} />
    </picture>
  </>
);

export default FirstPhoto;
