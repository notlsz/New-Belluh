import React, { useEffect, useState } from 'react';
import { pushState, enablePush, disablePush, pushAvailable, type PushState } from '../services/push';
import { trackEvent } from '../services/analytics';
import { useUi } from '../i18n';
import deviceSettings from '../i18n/ui/deviceSettings';
import SettingCard, { Switch } from './SettingCard';

const NotificationsToggle: React.FC<{ onShowToast: (m: string, t: 'success' | 'error' | 'info') => void }> = ({ onShowToast }) => {
  const T = useUi(deviceSettings).push;
  const COPY: Record<PushState, string> = { on: T.on, off: T.off, blocked: T.blocked, 'needs-install': T.needsInstall, unsupported: T.unsupported };
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<PushState>('off');
  const [busy, setBusy] = useState(false);
  useEffect(() => { pushAvailable().then(ok => { setReady(ok); if (ok) pushState().then(setState).catch(() => setState('unsupported')); }); }, []);
  if (!ready) return null;

  const toggle = async () => {
    setBusy(true);
    try {
      const next = state === 'on' ? await disablePush() : await enablePush();
      setState(next);
      trackEvent('push_toggled', { state: next });
      if (next === 'on') onShowToast(T.turnedOn, 'success');
      if (next === 'blocked') onShowToast(T.blockedToast, 'error');
    } catch { onShowToast(T.failed, 'error'); }
    setBusy(false);
  };
  const canToggle = state === 'on' || state === 'off';

  return (
    <SettingCard e={state === 'on' ? '🔔' : '🔕'} tone="butter" title={T.title} aside={canToggle && <Switch on={state === 'on'} label={T.rowTitle} busy={busy} onClick={toggle} />}>
      <p className="font-semibold text-slate-900">{T.rowTitle}</p>
      <p className="mt-0.5">{COPY[state]}</p>
    </SettingCard>
  );
};

export default NotificationsToggle;
