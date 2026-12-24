
import { useI18n, useUi, localQuestion } from '../i18n';
import journalEntry from '../i18n/ui/journalEntry';
import { Emoji } from '../lib/emoji3d';
import React, { useState, useRef } from 'react';
import { JournalEntry } from '../types';
import { MOOD_EMOJIS } from '../constants';
import { Lock, Heart, MapPin, Play, Pause, Sparkles, Pencil, Trash2, Check, X } from 'lucide-react';
import { TONES } from '../lib/deck';

/** How a voice note looks before it's heard: the same small wave every time, so nothing jumps while the list draws */
const BARS = [8, 14, 22, 12, 18, 28, 16, 9, 20, 26, 13, 17, 30, 21, 11, 15, 24, 18, 10, 22, 27, 14, 19, 12, 25, 16, 9, 21, 13, 8];

interface EntryCardProps {
  entry: JournalEntry;
  isCurrentUser: boolean;
  onLike?: (id: string) => void;
  onAskBelluh?: () => void;
  onDelete?: () => void;
  onUpdate?: (content: string) => void;
  showContext?: boolean;
  circleName?: string;
  circleColor?: string;
}
// One entry in Our story. A short one is said in the big voice, a long one is set to be read; theirs is on rose, yours on
// sky, and what only you can see is grey. The day it was is said once above it (src/pages/Timeline.tsx).

const EntryCard: React.FC<EntryCardProps> = ({ entry, isCurrentUser, onLike, onAskBelluh, onDelete, onUpdate, showContext, circleName }) => {
  const { d, tag } = useI18n();
  const J = useUi(journalEntry), T = J.entry;
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  // Edit Mode State
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(entry.content);

  let timeStr: string;
  try { timeStr = entry.timestamp.toLocaleTimeString(tag, { hour: 'numeric', minute: '2-digit' }); } catch { timeStr = entry.timestamp.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); }

  const togglePlay = () => {
      if (!entry.audioUrl) return;

      if (!audioRef.current) {
          audioRef.current = new Audio(entry.audioUrl);
          audioRef.current.onended = () => setIsPlaying(false);
      }
      
      if (isPlaying) {
          audioRef.current.pause();
      } else {
          audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
  };

  const handleSave = () => {
      if (onUpdate && editedContent.trim() !== entry.content) {
          onUpdate(editedContent);
      }
      setIsEditing(false);
  };

  const handleCancel = () => {
      setEditedContent(entry.content);
      setIsEditing(false);
  };

  const units = [...entry.content].reduce((n, c) => n + (c > '\u2e80' ? 2 : 1), 0), said = !entry.isPrivate && units <= 130 && !entry.content.includes('\n');
  const act = 'w-10 h-10 inline-flex items-center justify-center rounded-full text-slate-500 hover:text-slate-900 hover:bg-white/70 transition-colors';

  return (
    <article className="w-full overflow-hidden rounded-[2rem]" style={{ background: entry.isPrivate ? '#f3f6f8' : isCurrentUser ? TONES.sky.soft : TONES.rose.soft }}>
      {/* A photo comes first, as wide as the card */}
      {entry.mediaUrl && <img src={entry.mediaUrl} alt={T.memoryAlt} loading="lazy" decoding="async" className={`block w-full h-auto max-h-[30rem] object-cover ${entry.isPrivate ? 'grayscale-[0.5]' : ''}`} />}
      <div className="px-6 pt-5 pb-3.5 md:px-7 md:pt-6">
        <div className="flex items-center gap-3">
          <img src={entry.authorAvatar} alt="" className={`w-10 h-10 rounded-full object-cover bg-white shrink-0 ${entry.isPrivate ? 'grayscale opacity-60' : ''}`} />
          <p className="min-w-0 flex-1 text-[15px] leading-snug text-slate-500"><span className="font-semibold text-slate-900">{entry.authorName.split(' ')[0]}</span><span className="block text-[13.5px]">{timeStr}{showContext && circleName ? `, ${circleName}` : ''}</span></p>
          {entry.isPrivate && <span className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-slate-500" title={T.privateToYou}><Lock size={15} />{T.vault}</span>}
          {entry.mood && MOOD_EMOJIS[entry.mood] && <span className="shrink-0" title={J.moods[entry.mood.toLowerCase() as keyof typeof J.moods] ?? entry.mood}><Emoji e={MOOD_EMOJIS[entry.mood]} size={30} /></span>}
        </div>

        {entry.prompt && <p className="mt-5 text-[15px] font-semibold leading-snug" style={{ color: isCurrentUser ? TONES.sky.ink : TONES.rose.ink }}>{localQuestion(d, entry.prompt)}</p>}

        {entry.audioUrl && (
          <div className="mt-5 flex items-center gap-4 rounded-[1.4rem] bg-white p-3.5">
            <button onClick={togglePlay} aria-label={isPlaying ? T.pause : T.play} className="w-12 h-12 shrink-0 rounded-full bg-slate-900 text-white flex items-center justify-center hover:bg-black">{isPlaying ? <Pause size={17} className="fill-current" /> : <Play size={17} className="ml-0.5 fill-current" />}</button>
            <span className="flex-1 h-8 flex items-center gap-[3px] overflow-hidden" aria-hidden="true">{BARS.map((h, i) => <span key={i} className={`w-[3px] shrink-0 rounded-full ${isPlaying ? 'bg-slate-900 animate-pulse' : 'bg-slate-300'}`} style={{ height: h }} />)}</span>
            <span className="text-[13.5px] font-semibold text-slate-500">{T.voice}</span>
          </div>
        )}

        {isEditing ? (
          <textarea value={editedContent} onChange={(e) => setEditedContent(e.target.value)} className="mt-4 w-full bg-white p-4 rounded-2xl focus:outline-none focus:ring-2 focus:ring-slate-900 text-[17px] leading-relaxed resize-none" rows={Math.max(3, editedContent.split('\n').length)} autoFocus />
        ) : entry.content && (
          <p className={`${entry.prompt ? 'mt-1.5' : 'mt-4'} whitespace-pre-wrap text-slate-900 ${said ? 'font-display text-[1.75rem] md:text-[2.05rem] leading-[1.12] [text-wrap:pretty] entry-said' : 'text-[17px] leading-[1.6]'}`}>{entry.content}</p>
        )}

        <div className="mt-3 -mx-2.5 flex items-center gap-0.5">
          {entry.location && <span className="ml-2.5 min-w-0 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-slate-500"><MapPin size={15} className="shrink-0" /><span className="truncate">{entry.location}</span></span>}
          <span className="flex-1" />
          {isCurrentUser && (isEditing ? (
            <>
              <button onClick={handleCancel} aria-label={T.cancel} className={act} title={T.cancel}><X size={18} /></button>
              <button onClick={handleSave} aria-label={T.save} className="w-10 h-10 inline-flex items-center justify-center rounded-full bg-slate-900 text-white hover:bg-black" title={T.save}><Check size={18} /></button>
            </>
          ) : (
            <>
              {onUpdate && <button onClick={() => setIsEditing(true)} aria-label={T.edit} className={act} title={T.edit}><Pencil size={18} /></button>}
              {onDelete && <button onClick={onDelete} aria-label={T.delete} className={act} title={T.delete}><Trash2 size={18} /></button>}
            </>
          ))}
          {onAskBelluh && !entry.isPrivate && <button onClick={onAskBelluh} className="h-10 inline-flex items-center gap-1.5 px-3 rounded-full text-slate-600 hover:text-slate-900 hover:bg-white/70 transition-colors" title={T.askAbout}><Sparkles size={18} /><span className="text-[14.5px] font-semibold whitespace-nowrap">{T.ask}</span></button>}
          <button onClick={() => onLike && onLike(entry.id)} aria-label={entry.isLiked ? T.unlike : T.like} aria-pressed={!!entry.isLiked} className={`h-10 min-w-10 inline-flex items-center justify-center gap-1.5 px-2.5 rounded-full transition-colors ${entry.isLiked ? 'bg-white text-slate-900' : 'text-slate-500 hover:bg-white/70'}`}><Heart size={19} className={`transition-transform active:scale-75 ${entry.isLiked ? 'fill-current' : 'grayscale opacity-60'}`} />{(entry.likes || 0) > 0 && <span className="text-[13px] font-bold">{entry.likes}</span>}</button>
        </div>
      </div>
    </article>
  );
};

export default EntryCard;
