import React, { useState } from 'react';
import { useUi } from '../i18n';
import strings from '../i18n/ui/clarity';
import SettingCard, { PRESS, PRESS_SOFT, PRESS_QUIET } from './SettingCard';
import { clarityApi } from '../services/clarity';

// Clarity in Settings: off by default. Turning it on comes after a short explanation; turning it off deletes what it
// keeps. The name is neutral on purpose, so a partner glancing at Settings sees nothing that stands out.
export default function ClaritySettings({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const T = useUi(strings);
  const [reading, setReading] = useState(false);
  const [busy, setBusy] = useState(false);
  const turnOn = async () => { setBusy(true); const r = await clarityApi.on(); setBusy(false); if (r) { setReading(false); onChange(true); } };
  const turnOff = async () => { if (!window.confirm(T.confirmOff)) return; setBusy(true); const r = await clarityApi.off(); setBusy(false); if (r) onChange(false); };
  return (
    <SettingCard e="🫧" tone="lilac" title={T.name}
      aside={on ? <button onClick={turnOff} disabled={busy} className={`shrink-0 ${PRESS_SOFT}`}>{T.turnOff}</button> : !reading && <button onClick={() => setReading(true)} className={`shrink-0 ${PRESS}`}>{T.turnOn}</button>}>
      <p>{on ? <span className="font-semibold text-slate-900">{T.on} </span> : null}{T.settingsBody}</p>
      {reading && !on && (
        <div className="mt-4 rounded-[1.5rem] bg-white p-5">
          <p className="font-display text-[1.45rem] leading-[1.1] text-slate-900 mb-3">{T.introTitle}</p>
          <div className="flex flex-col gap-3 mb-5">{T.intro.map((line, i) => <p key={i}>{line}</p>)}</div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button onClick={turnOn} disabled={busy} className={PRESS}>{T.confirmOn}</button>
            <button onClick={() => setReading(false)} className={PRESS_QUIET}>{T.notNow}</button>
          </div>
        </div>
      )}
    </SettingCard>
  );
}
