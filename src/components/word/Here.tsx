// One phone for everybody at the table (docs/dont-say-it.md).
import React from 'react';
import Game from './Game';
import { useHere } from './useHere';

const Here: React.FC<{ onClose: () => void }> = ({ onClose }) => { const store = useHere(); React.useEffect(() => { if (store.state === 'gone') onClose(); }, [store.state]); return store.table ? <Game store={store} onClose={onClose} /> : null; };
export default Here;
