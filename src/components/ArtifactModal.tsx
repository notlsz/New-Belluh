import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Play } from 'lucide-react';
import BelluhOrb from './BelluhOrb';
import Page from './deck/Sheet';
import Fit from './deck/Fit';
import { Big } from '../lib/emoji3d';
import { TONES } from '../lib/deck';
import { JournalEntry } from '../types';
import { generateFutureLetter } from '../services/geminiService';
import { useI18n, useUi } from '../i18n';
import artifact from '../i18n/ui/artifact';

/** A color a moment, in turn */
const REEL = [TONES.rose, TONES.sky, TONES.butter, TONES.lilac, TONES.mint, TONES.peach];

interface ArtifactModalProps {
  type: 'reel' | 'letter';
  onClose: () => void;
  entries: JournalEntry[];
  currentUserId: string;
  userName: string;
  partnerName: string;
}

const ArtifactModal: React.FC<ArtifactModalProps> = ({ type, onClose, entries, currentUserId, userName, partnerName }) => {
  const { f, date } = useI18n();
  const T = useUi(artifact);
  const first = (n: string) => n.trim().split(/\s+/)[0] || n, who = { me: first(userName), partner: first(partnerName) };
  // Reel State
  const [currentReelIndex, setCurrentReelIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  // Letter State
  const [letterContent, setLetterContent] = useState<string | null>(null);
  const [isLoadingLetter, setIsLoadingLetter] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);

  // Filter entries for the Reel (Entries with media or significant text)
  // The ten that say most: loved, with a photo, or more than a few words. Played from the first to the latest.
  const reelEntries = React.useMemo(() => entries.map((e, i) => ({ e, i, n: (e.isLiked ? 3 : 0) + (e.mediaUrl ? 2 : 0) + (e.content.length > 50 ? 1 : 0) })).filter(x => x.e.mediaUrl || x.e.content.trim().length >= 12)
    .sort((a, b) => b.n - a.n || a.i - b.i).slice(0, 10).map(x => x.e).sort((a, b) => +a.timestamp - +b.timestamp), [entries]);
  const currentEntry = reelEntries[currentReelIndex];

  // Letter Generation & Loading Animation
  useEffect(() => {
    if (type === 'letter' && !letterContent) {
        setIsLoadingLetter(true);
        
        // Simulate sophisticated loading steps
        const steps = setInterval(() => {
            setLoadingStep(prev => (prev < 4 ? prev + 1 : prev));
        }, 1500);

        generateFutureLetter(entries, userName, partnerName).then(text => {
            setLetterContent(text);
            setIsLoadingLetter(false);
            clearInterval(steps);
        });
        
        return () => clearInterval(steps);
    }
  }, [type, entries, partnerName, userName, letterContent]);

  // Reel Auto-Advance
  useEffect(() => {
      if (type !== 'reel' || !isPlaying) return;
      
      const interval = setInterval(() => {
          setProgress(prev => {
              if (prev >= 100) {
                  if (currentReelIndex < reelEntries.length - 1) {
                      setCurrentReelIndex(curr => curr + 1);
                      return 0;
                  } else {
                      setIsPlaying(false);
                      return 100;
                  }
              }
              return prev + 1; // 100 steps * 50ms = 5000ms duration
          });
      }, 50);

      return () => clearInterval(interval);
  }, [type, isPlaying, currentReelIndex, reelEntries.length]);

  const handleNextReel = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (currentReelIndex < reelEntries.length - 1) {
          setCurrentReelIndex(prev => prev + 1);
          setProgress(0);
      } else {
          onClose();
      }
  };

  const handlePrevReel = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (currentReelIndex > 0) {
          setCurrentReelIndex(prev => prev - 1);
          setProgress(0);
      }
  };

  // Dynamic Date 5 years in future
  const futureDate = new Date();
  futureDate.setFullYear(futureDate.getFullYear() + 5);
  const displayDate = date(futureDate, { month: 'long', year: 'numeric' });

  if (type === 'letter') return (
    <Page title={`${T.letterFrom} ${f(T.names, who)}`} heading={false} onClose={onClose} bg={TONES.rose.bg}>
      {isLoadingLetter ? (
        <div className="min-h-[62dvh] flex flex-col items-center justify-center text-center" role="status">
          <BelluhOrb size={84} thinking />
          <p className="mt-8 font-display text-[2rem] leading-[1.06] text-slate-900 [text-wrap:balance]">{[T.stepConnect, T.stepPredict, T.stepPatterns, T.stepDraft][Math.min(loadingStep, 3)]}</p>
        </div>
      ) : (
        <>
          <p className="pt-9 pr-12 text-[16px] font-semibold text-slate-700">{f(T.unlocks, { date: displayDate })}</p>
          <h2 className="mt-2 font-display text-[2.7rem] md:text-[3.4rem] leading-[1.01] text-slate-900 [text-wrap:balance]">{T.letterFrom} {f(T.names, who)}</h2>
          <div className="mt-6 rounded-[1.9rem] bg-white px-6 py-7 md:px-9 md:py-9 text-[18px] leading-[1.62] text-slate-900 whitespace-pre-wrap [text-wrap:pretty]">{letterContent}</div>
          <p className="mt-4 flex items-center gap-2 text-[15px] font-medium text-slate-700"><BelluhOrb size={24} /> {T.prediction}</p>
          <button onClick={onClose} className="deck-btn w-full mt-5 bg-slate-900 text-white hover:bg-black">{T.seal}</button>
        </>
      )}
    </Page>
  );

  // The reel: your own moments, one a screen, a photo as it is and words on a color of their own
  const tone = REEL[currentReelIndex % REEL.length];
  return createPortal(
    <div data-app className="fixed inset-0 z-[110] flex items-center justify-center md:p-6 bg-slate-900/40 animate-fade-in font-sans" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={T.highlight} onClick={e => { e.stopPropagation(); setIsPlaying(!isPlaying); }}
        className="relative w-full h-full md:w-auto md:h-[88vh] md:aspect-[9/16] md:rounded-[2.2rem] overflow-hidden flex flex-col transition-[background-color] duration-500" style={{ background: tone.bg }}>
        {currentEntry?.mediaUrl && <img key={currentEntry.id} src={currentEntry.mediaUrl} className="absolute inset-0 w-full h-full object-cover animate-fade-in" alt={T.memoryAlt} />}

        <div className="absolute top-[max(1rem,env(safe-area-inset-top))] left-4 right-4 z-40 flex gap-1.5" aria-hidden>
          {reelEntries.map((_, idx) => (
            <span key={idx} className="flex-1 h-1.5 rounded-full overflow-hidden bg-white/60"><span className="block h-full rounded-full bg-slate-900 transition-[width] duration-75 ease-linear" style={{ width: idx < currentReelIndex ? '100%' : idx === currentReelIndex ? `${progress}%` : '0%' }} /></span>
          ))}
        </div>
        <button onClick={e => { e.stopPropagation(); onClose(); }} aria-label={T.close} className="absolute top-[max(2.1rem,calc(env(safe-area-inset-top)+1.1rem))] right-4 z-50 w-12 h-12 rounded-full bg-white text-slate-900 flex items-center justify-center"><X size={22} /></button>

        {/* A third to go back, a third to go on, and the middle to stop */}
        <div className="absolute inset-0 z-30 flex">
          <div className="w-1/3 h-full cursor-pointer" onClick={handlePrevReel} />
          <div className="w-1/3 h-full cursor-pointer flex items-center justify-center">{!isPlaying && currentEntry && <span className="w-20 h-20 rounded-full bg-white flex items-center justify-center animate-scale-in"><Play size={30} className="fill-slate-900 text-slate-900 ml-1" /></span>}</div>
          <div className="w-1/3 h-full cursor-pointer" onClick={handleNextReel} />
        </div>

        {currentEntry ? (
          <div className="relative z-20 flex-1 min-h-0 flex flex-col p-5 pt-[max(4.4rem,calc(env(safe-area-inset-top)+3.4rem))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <div className={`self-start flex items-center gap-3 ${currentEntry.mediaUrl ? 'rounded-full bg-white p-1.5 pr-5' : ''}`}>
              <img src={currentEntry.authorAvatar} className="w-11 h-11 rounded-full object-cover bg-white" alt="" />
              <span className="min-w-0"><span className="block text-[16px] leading-tight font-semibold text-slate-900">{currentEntry.authorName.split(' ')[0]}</span><span className="block text-[14px] leading-tight text-slate-700">{date(currentEntry.timestamp, { year: 'numeric', month: 'long', day: 'numeric' })}</span></span>
            </div>
            {currentEntry.mediaUrl ? (
              (currentEntry.content || currentEntry.prompt) && (
                <div className="mt-auto rounded-[1.7rem] bg-white px-5 py-4">
                  {currentEntry.prompt && <p className="mb-1 text-[14.5px] leading-snug text-slate-600">{currentEntry.prompt}</p>}
                  {currentEntry.content && <p className="font-display text-[1.6rem] leading-[1.12] text-slate-900 line-clamp-6 [overflow-wrap:anywhere]">{currentEntry.content}</p>}
                </div>
              )
            ) : (
              <>
                <div className="mt-6 flex-1 min-h-0 flex flex-col justify-center"><Fit key={currentEntry.id} text={f(T.quoted, { text: currentEntry.content })} max={56} min={20} /></div>
                {currentEntry.prompt && <p className="mt-4 text-[16px] leading-snug text-slate-700">{currentEntry.prompt}</p>}
              </>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center px-8 text-center"><Big e="🎬" size={92} /><p className="mt-5 font-display text-[1.9rem] leading-[1.08] text-slate-900 [text-wrap:balance]">{T.noHighlights}</p></div>
        )}
      </div>
    </div>, document.body);
};

export default ArtifactModal;