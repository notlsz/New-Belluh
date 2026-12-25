
import { useI18n, useUi, localQuestion } from '../i18n';
import Fit from '../components/deck/Fit';
import journalEntry from '../i18n/ui/journalEntry';
import React, { useEffect, useState, useRef } from 'react';
import { EntryType, Mood } from '../types';
import { DAILY_PROMPTS, MOOD_EMOJIS } from '../constants';
import { questionForDay } from '../lib/daily';
import { Mic, Image as ImageIcon, X, Loader2, Lock, Users } from 'lucide-react';
import { groundSoft, lineOf } from '../lib/deck';
import drawUi from '../i18n/ui/draw';
import { Framed } from '../components/draw/Framed';
import { roomsOf, type One } from '../lib/draw/who';
import { transcribeAudio } from '../services/geminiService';
import { uploadPrivate } from '../services/media';
import { Emoji } from '../lib/emoji3d';
import { placesOn, setPlacesOn, herePlace, whereFor } from '../lib/places';
import mapUi from '../i18n/ui/map';

interface JournalProps {
  onAddEntry: (content: string, mood: Mood | undefined, type: EntryType, prompt?: string, isPrivate?: boolean, audioUrl?: string, mediaUrl?: string, where?: { lat: number; lng: number } | null) => Promise<boolean>;
  /** It hangs, and they've seen it */
  onDone: () => void;
  partnerName: string;
  initialPrompt?: string;
  /** Words already said (Saudade's "write this down ..."): the entry starts with them, for the person to finish and save. */
  initialText?: string;
  userName?: string;
  partnerHasEntry?: boolean;
  /** Today's portrait instead (docs/draw-me.md) */
  onDraw?: () => void;
  /** What each of the two wears: the frame it hangs in */
  who?: { me: One; them: One | null } | null;
}

const Journal: React.FC<JournalProps> = ({ onAddEntry, onDone, partnerName, initialPrompt, initialText, onDraw, who }) => {
  const { d, f } = useI18n();
  const a = d.app, c = d.app.compose;
  const J = useUi(journalEntry), T = J.compose, DR = useUi(drawUi), them = (partnerName || '').split(' ')[0];
  const [content, setContent] = useState(initialText ?? '');
  const [selectedMood, setSelectedMood] = useState<Mood | undefined>(undefined);
  // "+" opens a blank page; today's question is one tap away. Opening from the question card starts on it.
  const todaysQuestion = questionForDay(DAILY_PROMPTS);
  const [dailyPrompt, setDailyPrompt] = useState<string | null>(initialPrompt || null);
  const [isPrivate, setIsPrivate] = useState(false);
  const [pinOn, setPinOn] = useState(placesOn());
  const MU = useUi(mapUi);
  const [step, setStep] = useState<'write' | 'success'>('write');
  
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isUploading, setIsUploading] = useState(false); // New state to track upload independently
  const [hasImage, setHasImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [uploadFailed, setUploadFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      // Intelligent MIME type detection
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') 
        ? 'audio/webm;codecs=opus' 
        : MediaRecorder.isTypeSupported('audio/mp4') 
            ? 'audio/mp4' 
            : 'audio/webm';
      
      // Sam Altman Fix: Set lower bitrate (64kbps) for faster upload/transcription speed
      const options: MediaRecorderOptions = { 
          mimeType,
          audioBitsPerSecond: 64000 
      };

      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        if (audioChunksRef.current.length === 0) return;

        const finalMimeType = mediaRecorder.mimeType || mimeType || 'audio/webm';
        const fileExt = finalMimeType.includes('mp4') ? 'mp4' : 'webm';
        
        const audioBlob = new Blob(audioChunksRef.current, { type: finalMimeType });
        const reader = new FileReader();
        
        // Block interaction immediately
        setIsTranscribing(true);
        setIsUploading(true);

        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
            if (reader.result) {
                const fullDataUrl = reader.result as string;
                const base64Audio = fullDataUrl.split(',')[1];
                
                // 1. Kick off Transcription (Priority for User Feedback)
                transcribeAudio(base64Audio, finalMimeType)
                    .then(text => {
                        setContent(prev => prev + (prev ? ' ' : '') + text);
                    })
                    .catch(err => {
                        console.error("Transcription failed", err);
                    })
                    .finally(() => {
                        setIsTranscribing(false); // Unblock text input ASAP
                    });

                // 2. Upload to private storage in the background; the entry keeps a reference, not a link that expires
                uploadPrivate('voice', audioBlob, fileExt, finalMimeType)
                    .then(ref => { if (ref) setAudioUrl(ref); else setUploadFailed(true); })
                    .finally(() => {
                        setIsUploading(false); // Unblock Next button
                    });
            }
        };
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Microphone access denied:", err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const handleMicClick = () => {
      if (isRecording) {
          stopRecording();
      } else {
          startRecording();
      }
  };

  const handleImageClick = () => {
      if (hasImage) {
          setHasImage(false);
          setImagePreview(null);
          setPhotoFile(null);
      } else {
          fileInputRef.current?.click();
      }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
          setPhotoFile(file);
          const reader = new FileReader();
          reader.onloadend = () => {
              setImagePreview(reader.result as string);
              setHasImage(true);
          };
          reader.readAsDataURL(file);
      }
  };

  const handleDeleteAudio = () => {
      setAudioUrl(null);
      setUploadFailed(false);
  }

  const handleFinalSubmit = async () => {
       if (isSaving) return;
       setIsSaving(true);
       // Photos go to private storage instead of being stuffed into the database as text
       let photoRef: string | undefined;
       if (hasImage && photoFile) {
           const ext = (photoFile.name.split('.').pop() || 'jpg').toLowerCase();
           photoRef = (await uploadPrivate('photos', photoFile, ext, photoFile.type || 'image/jpeg')) ?? undefined;
       }
       const where = await whereFor(hasImage ? photoFile : null);
       const kept = await onAddEntry(
           content, 
           selectedMood, 
           hasImage ? EntryType.Photo : (audioUrl ? EntryType.Voice : (dailyPrompt ? EntryType.Prompt : EntryType.Freeform)), 
           dailyPrompt ?? undefined, 
           isPrivate, 
           audioUrl || undefined, 
           photoRef ?? (hasImage ? imagePreview || undefined : undefined),
           where
       );
       setIsSaving(false);
       // What didn't get through is still here to send again
       if (kept) setStep('success');
  };

  useEffect(() => { if (step !== 'success') return; const t = window.setTimeout(onDone, 2300); return () => clearTimeout(t); }, [step]);

  const isBusy = isTranscribing || isUploading, room = roomsOf(who?.me ?? { id: '', name: '', color: null }, who?.them ?? null).mine;

  // Set the way it will be read in Our story
  const brief = !content.includes('\n') && [...content].reduce((n, x) => n + (x > '\u2e80' ? 2 : 1), 0) <= 130;
  // The ground says who will read it: rose for the two of you, grey for you alone
  return (
    <div className="h-full overflow-y-auto transition-[background-color] duration-500" style={{ background: isPrivate ? '#e9eef2' : groundSoft('rose') }}>
      <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileSelect} />
      {step === 'success' ? (
        <div className="min-h-full px-6 flex flex-col items-center justify-center text-center cursor-pointer" onClick={onDone} role="status" data-testid="hanging">
           {/* What's written hangs in the museum too; what's only for them does so under a cloth */}
           <div className="w-[min(15rem,60vw)] frame-in"><Framed small color={room.frame} paper={room.paper} cloth={isPrivate ? room.cloth : null}>{hasImage && imagePreview ? <img src={imagePreview} alt="" className="absolute inset-0 w-full h-full object-cover" /> : <span className="absolute inset-[8%] flex items-center justify-center text-center"><Fit text={lineOf(content, 90) || '🎙️'} max={31} min={13} whole className="w-full leading-[1.14] [text-wrap:balance] [overflow-wrap:anywhere]" /></span>}</Framed></div>
           <h2 className="mt-9 font-display text-[2.7rem] leading-none text-slate-900 [text-wrap:balance]">{isPrivate ? DR.under : DR.hanging}</h2>
           <p className="mt-4 text-slate-700 text-[17px] max-w-xs leading-[1.45] [text-wrap:balance]">{!isPrivate ? f(T.sharedWith, { partner: partnerName || c.yourPartner }) : DR.onlyYou}</p>
        </div>
      ) : (
        <div className="min-h-full max-w-xl mx-auto px-5 md:px-6 pt-[5.2rem] md:pt-24 pb-6 md:pb-12 flex flex-col">
            {/* At the top, so the keyboard never covers it */}
            {!isRecording && !isBusy && <button onClick={handleFinalSubmit} disabled={isSaving || !(content.trim() || hasImage || audioUrl)} className="fixed z-50 top-4 right-4 md:right-8 md:top-6 h-12 min-w-[5.5rem] px-6 bg-slate-900 text-white rounded-full font-semibold text-[16px] inline-flex items-center justify-center hover:bg-black transition-opacity disabled:opacity-30">
                {isSaving ? <Loader2 size={18} className="animate-spin" aria-label={c.save} /> : c.save}
            </button>}
            {dailyPrompt ? (
                <>
                    <p className="text-[15px] font-semibold text-slate-600">{dailyPrompt === todaysQuestion ? a.todaysQuestion : c.prompt}</p>
                    <h2 className="mt-1.5 font-display text-[2.15rem] md:text-[2.7rem] text-slate-900 leading-[1.05] [text-wrap:balance] [word-break:auto-phrase]">{localQuestion(d, dailyPrompt)}</h2>
                    <button type="button" onClick={() => setDailyPrompt(null)} className="self-start mt-2 h-11 text-[15.5px] font-semibold text-slate-600 hover:text-slate-900">{c.writeFreely}</button>
                </>
            ) : (
                <>
                    <h2 className="font-display text-[2.6rem] md:text-[3.2rem] text-slate-900 leading-[1.02] [text-wrap:balance] [word-break:auto-phrase]">{c.title}</h2>
                    {onDraw && them && <button type="button" onClick={onDraw} className="mt-5 w-full rounded-[1.6rem] bg-white pl-4 pr-5 py-3 flex items-center gap-4 text-left hover:bg-slate-50" data-testid="compose-draw"><span className="w-[3.4rem] shrink-0"><Framed small color={room.frame} paper={room.paper}><span className="absolute inset-0 flex items-center justify-center"><Emoji e="✏️" size="64%" /></span></Framed></span><span className="min-w-0"><span className="block font-display text-[1.45rem] leading-[1.1] text-slate-900">{f(DR.drawName, { name: them })}</span><span className="mt-0.5 block text-[15px] leading-snug text-slate-600">{DR.dailyB}</span></span></button>}
                    <button type="button" onClick={() => setDailyPrompt(todaysQuestion)} className="self-start mt-1.5 h-11 text-[15.5px] font-semibold text-slate-600 hover:text-slate-900">{c.answerQuestion}</button>
                </>
            )}
            {hasImage && imagePreview && (
                <div className="relative mt-3 w-full rounded-[1.8rem] overflow-hidden animate-scale-in">
                    <img src={imagePreview} alt={T.attachedAlt} className="w-full max-h-[19rem] object-cover" />
                    <button onClick={handleImageClick} aria-label={T.removePhoto} className="absolute top-3 right-3 h-11 w-11 rounded-full bg-black/55 text-white flex items-center justify-center"><X size={18} /></button>
                </div>
            )}
            {(audioUrl || isUploading || uploadFailed) && !isRecording && (
                <div className="mt-3 flex items-center gap-3 bg-white min-h-[3.6rem] pl-5 pr-2 rounded-[1.6rem] animate-slide-up">
                    {isUploading ? <Loader2 size={20} className="animate-spin" /> : <Mic size={22} />}
                    <span className="flex-1 text-[15.5px] font-semibold text-slate-900">{isUploading ? T.savingVoice : uploadFailed ? T.voiceFailed : T.voiceReady}</span>
                    {!isUploading && <button onClick={handleDeleteAudio} aria-label={T.removeVoice} className="h-11 w-11 flex items-center justify-center text-slate-500 hover:text-slate-900"><X size={18} /></button>}
                </div>
            )}
            {/* Written the way it will be read: a short line in the big voice, a long one set for reading (src/components/EntryCard.tsx) */}
            <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={isTranscribing ? c.transcribing : c.placeholder}
                className={`mt-4 w-full min-h-[9rem] bg-transparent text-slate-900 placeholder:text-slate-900/30 focus:outline-none resize-none flex-1 transition-opacity duration-300 ${brief ? 'font-display text-[1.9rem] md:text-[2.2rem] leading-[1.14]' : 'text-[1.15rem] leading-[1.6]'}`}
                style={{ opacity: isTranscribing ? 0.5 : 1 }}
                autoFocus
                disabled={isTranscribing}
            />
            <div className="pt-4">
                <div role="radiogroup" aria-label={c.whoSees} className="w-full h-[3.4rem] p-1 rounded-full bg-white/70 grid grid-cols-2 text-[15.5px] font-semibold">
                    {([[false, <Users key="u" size={18} className="shrink-0" />, (partnerName || '').split(' ')[0] ? f(c.withPartner, { partner: (partnerName || '').split(' ')[0] }) : d.common.shared], [true, <Lock key="l" size={18} className="shrink-0" />, c.justMe]] as [boolean, React.ReactNode, string][]).map(([v, icon, label]) => (
                        <button key={String(v)} type="button" role="radio" aria-checked={isPrivate === v} onClick={() => setIsPrivate(v)} className={`min-w-0 px-3 rounded-full inline-flex items-center justify-center gap-2 transition-colors ${isPrivate === v ? 'bg-white text-slate-900 shadow-[0_6px_16px_-10px_rgba(15,23,42,.5)]' : 'text-slate-600'}`}>{icon}<span className="truncate">{label}</span></button>
                    ))}
                </div>
                <p className="mt-2.5 text-center text-[14px] leading-snug text-slate-600 [text-wrap:balance]">{isPrivate ? f(c.privateNote, { partner: partnerName || c.yourPartner }) : f(c.sharedNote, { partner: partnerName || c.yourPartner })}</p>
                <div className="mt-4 grid grid-cols-9" role="group" aria-label={`${c.howFelt} ${c.optional}`}>
                    {Object.values(Mood).map((m) => (
                        <button key={m} type="button" aria-label={J.moods[m.toLowerCase() as keyof typeof J.moods] ?? m} aria-pressed={selectedMood === m} title={J.moods[m.toLowerCase() as keyof typeof J.moods] ?? m}
                            onClick={() => setSelectedMood(selectedMood === m ? undefined : m)}
                            className={`h-12 flex items-center justify-center transition-all ${selectedMood === m ? 'scale-125' : selectedMood ? 'opacity-35 hover:opacity-100' : 'hover:scale-110'}`}>
                            <Emoji e={MOOD_EMOJIS[m]} size={30} />
                        </button>
                    ))}
                </div>
                <div className="mt-1 flex items-center justify-center gap-3">
                    <button onClick={handleMicClick} disabled={isBusy} aria-label={isRecording ? T.stopRecording : T.recordVoice} className={`h-14 min-w-14 rounded-full flex items-center justify-center ${isRecording ? 'bg-slate-900 px-6' : ''}`}>
                        {isRecording ? <span className="w-4 h-4 bg-[#fbd5ea] rounded-[4px] animate-pulse" /> : (isTranscribing ? <Loader2 size={22} className="animate-spin" /> : <Mic size={28} />)}
                    </button>
                    {!isRecording && !isBusy && <button onClick={handleImageClick} aria-label={c.addPhoto} className="w-14 h-14 rounded-full flex items-center justify-center"><ImageIcon size={28} /></button>}
                    {!isRecording && !isBusy && <button type="button" onClick={() => { const on = !pinOn; setPinOn(on); setPlacesOn(on); if (on) void herePlace(); }} aria-label={MU.pinHere} aria-pressed={pinOn} title={pinOn ? MU.pinned : MU.pinHere} className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${pinOn ? '' : 'grayscale opacity-45 hover:opacity-80'}`}><Emoji e="📍" size={28} /></button>}
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default Journal;
