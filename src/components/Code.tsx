// A code to point a phone at: on a big screen, a poster, a card on a table
import React, { useMemo } from 'react';
import { qrMatrix, qrPath } from '../lib/qr';

const Code: React.FC<{ url: string; className?: string }> = ({ url, className = '' }) => { const q = useMemo(() => { const m = qrMatrix(url); return m ? qrPath(m) : null; }, [url]); return q && <svg viewBox={`0 0 ${q.size} ${q.size}`} className={className} role="img" aria-label={url} shapeRendering="crispEdges"><rect width={q.size} height={q.size} rx="2" fill="#fff" /><path d={q.d} fill="#0b0b0c" /></svg>; };
export default Code;
