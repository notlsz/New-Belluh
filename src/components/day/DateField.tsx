// The day it started, said the way it's said here, with the phone's own picker lying over it (docs/day.md)
import React, { useEffect, useId, useRef, useState } from 'react';
import { canBe, today } from '../../lib/day/count';
import { localDate } from '../../lib/deck';

const DateField: React.FC<{ value: string; onChange: (v: string) => void; label: string; say: (d: Date) => string }> = ({ value, onChange, label, say }) => {
  // The page may have been written days ago: what today is comes in once it's up. A day picked before that counts.
  const id = useId(), d = canBe(value) ? localDate(value) : null, ref = useRef<HTMLInputElement>(null), [max, setMax] = useState<string>(); useEffect(() => { setMax(today()); const early = ref.current?.value; if (early && early !== value) onChange(early); }, []);
  return (
    <div className="day-date" data-set={d ? '' : undefined}>
      <label htmlFor={id} className="font-display">{d ? say(d) : label}</label>
      <input id={id} ref={ref} type="date" value={value} min="1940-01-01" max={max} aria-label={label} onClick={() => { try { ref.current?.showPicker?.(); } catch { /* it opens by itself there */ } }} onChange={e => onChange(e.target.value)} data-testid="day-date" />
    </div>
  );
};
export default DateField;
