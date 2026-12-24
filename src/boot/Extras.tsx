// What can lie over any page: the first-visit privacy choice where the law asks for one, and the privacy center when
// someone opens it. Neither is downloaded until it's needed.
import React, { useEffect, useState } from 'react';
import { hasChosen, inGdprRegion, openPrivacyCenter, PRIVACY_CENTER_EVENT } from '../lib/consent';

const PrivacyCenter = React.lazy(() => import('../components/PrivacyCenter'));
const ConsentBanner = React.lazy(() => import('../components/ConsentBanner'));
/** The center listens for its own opening once it's here; this repeats the press that brought it */
const Opened: React.FC = () => { useEffect(() => { openPrivacyCenter(); }, []); return null; };

const Extras: React.FC = () => {
  const [center, setCenter] = useState(false);
  const [banner] = useState(() => inGdprRegion() && !hasChosen());
  useEffect(() => {
    if (center) return;
    const on = () => setCenter(true);
    window.addEventListener(PRIVACY_CENTER_EVENT, on);
    return () => window.removeEventListener(PRIVACY_CENTER_EVENT, on);
  }, [center]);
  return (
    <React.Suspense fallback={null}>
      {center && <><PrivacyCenter /><Opened /></>}
      {banner && <ConsentBanner />}
    </React.Suspense>
  );
};

export default Extras;
