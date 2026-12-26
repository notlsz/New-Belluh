# Cuts, tunes and levels the recorded notes a kiss is played on into two small files and an index (docs/kiss-song.md). Everything recorded is from VSCO 2 Community Edition by Versilian
# Studios (CC0, https://github.com/sgossner/VSCO-2-CE); the drums and the voices are made here. Needs numpy, scipy and ffmpeg, and that library's folder:
#   python3 scripts/kiss-sounds.py /path/to/VSCO-2-CE
# writes public/sounds/kiss-1.mp3 (the piano and the harp, which come first), kiss-2.mp3 (everybody else) and src/lib/kiss/bank.ts, which says where in them each note is.
import hashlib, subprocess, tempfile, wave, numpy as np, os, sys
if len(sys.argv) < 2: sys.exit('where is VSCO-2-CE?')
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
from scipy.signal import butter, sosfiltfilt, sosfilt
V=sys.argv[1]; R=44100; rng=np.random.default_rng(7)
N={n:i for i,n in enumerate(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'])}
midi=lambda s: 12*(int(s[-1])+1)+N[s[:-1]]; hz=lambda m: 440*2**((m-69)/12)
def rd(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','1','-ar',str(R),'-'],capture_output=True).stdout,np.float32).astype(float)
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo/(R/2),min(.99,hi/(R/2))],'band',output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f/(R/2),'low',output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f/(R/2),'high',output='sos'),x)
def onset(x,t=.03): return max(0,int(np.argmax(np.abs(x)>np.abs(x).max()*t))-int(.0015*R))
def tuned(x,m,a=.12,b=1.4):
    """What it's really tuned to: the first few harmonics, fitted together"""
    y=x[int(a*R):int(b*R)]; n=1<<18; S=np.abs(np.fft.rfft(y*np.hanning(len(y)),n)); best=(0,0)
    for c in np.arange(-45,46,1.0):
        f=hz(m+c/100); s=sum(np.log1p(S[int(round(f*k*n/R))]) for k in range(1,7) if f*k<9000)
        if s>best[0]: best=(s,c)
    return best[1]
def env(x,a,r):
    x=x.copy(); A=max(1,int(a*R)); Z=max(1,int(r*R)); x[:A]*=np.linspace(0,1,A); x[-Z:]*=.5+.5*np.cos(np.linspace(0,np.pi,Z)); return x
out={}; 
def put(name,x,m=None,rms=None,at=(0,.5)):
    seg=x[int(at[0]*R):int(at[1]*R)]; g=(10**(rms/20))/(np.sqrt(np.mean(seg**2))+1e-9) if rms is not None else 1; y=x*g; pk=np.abs(y).max(); 
    if pk>.97: y*=.97/pk
    out[name]=(y,m); print(name.ljust(8), f'{len(y)/R:4.2f}s peak {20*np.log10(np.abs(y).max()):5.1f} rms {20*np.log10(np.sqrt(np.mean(y[int(at[0]*R):int(at[1]*R)]**2))):5.1f}', '' if m is None else f'midi {m:.2f}')
# Piano: an upright, its middle layer, with the hammer's bite taken off: it's half past nine in the evening
for n,ln in [('C2',3.0),('G2',3.0),('C3',2.8),('G3',2.6),('C4',2.6),('G4',2.3),('C5',2.1),('G5',1.7),('C6',1.4)]:
    p=[f'{V}/Keys/Upright Nr1/UR1_{n}_mf_RR{r}.wav' for r in (1,2)]; p=[q for q in p if os.path.exists(q)]
    if not p: print('no',n); continue
    x=rd(p[0]); x=x[onset(x):]; m=midi(n); c=tuned(x,m); x=lp(x,3600 if m<60 else 5200,1); x=hp(x,38); x=env(x[:int(ln*R)],.0015,min(.9,ln*.4)); put(f'p{m}',x,m+c/100,-19)
for n,ln in [('G3',2.2),('D4',2.2),('A4',1.9),('E5',1.7),('B5',1.3)]:
    x=rd(f'{V}/Strings/Harp/KSHarp_{n}_mf.wav'); x=x[onset(x,.05):]; m=midi(n); c=tuned(x,m); put(f'h{m}',env(hp(x,90)[:int(ln*R)],.0012,ln*.45),m+c/100,-22)
# Strings are written an octave lower than they sound
for fam,pre,path,notes,ln in [('c','susvib','Cello Section/susvib',['C1','G1','D2','A2','E3','B3'],3.6),('v','VlnEns_susVib','Violin Section/susVib',['G2','D3','A3','E4','B4'],3.6),('a','ViolaEns_susvib','Viola Section/susvib',['C2','G2','D3','A3'],3.6)]:
    for n in notes:
        q=[f'{V}/Strings/{path}/{pre}_{n}_{v}.wav' for v in (['v2','v1'] if fam=='v' else ['v2_1','v3_1','v1_1'])]; q=[z for z in q if os.path.exists(z)]; x=rd(q[0]); m=midi(n)+12; s=onset(x,.06); x=x[s:]
        c=tuned(x,m,.7,2.6); y=x[:int(ln*R)]; k=lp(np.abs(y),3,1)+1e-4; y=y*(np.median(k[int(.5*R):int(3*R)])/np.maximum(k,np.median(k)*.35))**.55   # an even bow
        put(f'{fam}{m}',env(hp(y,60 if fam=='c' else 150),.012,.5),m+c/100,-20,(.6,2.6))
for n,ln in [('G4',1.8),('C5',1.7),('G5',1.5),('C6',1.3)]:
    x=rd(f'{V}/Percussion/Glock/glock_medium_{n}.wav'); x=x[onset(x):]; m=midi(n)+12; c=tuned(x,m,.05,.9); put(f'g{m}',env(lp(hp(x,500),7000,1)[:int(ln*R)],.001,ln*.5),m+c/100,-25)
# Voices: twelve people on one vowel, none of them quite together
def voices(m,ln=3.4,vow='ah'):
    T=np.arange(int(ln*R))/R; y=np.zeros(len(T)); F={'ah':[(730,90,1),(1130,110,.55),(2550,160,.22),(3350,220,.13)],'oo':[(370,70,1),(760,90,.38),(2350,160,.06),(3100,200,.04)]}[vow]; sc=1.0 if m>=60 else .9
    for v in range(14):
        det=rng.normal(0,7); rate=rng.uniform(4.7,6.0); dep=rng.uniform(9,24); ph=rng.uniform(0,6.28); drift=np.interp(T,np.linspace(0,ln,7),rng.normal(0,5,7)); late=rng.uniform(0,.09); vib=dep*np.clip((T-.35-late)/.7,0,1)*np.sin(2*np.pi*rate*T+ph)
        f=hz(m+(det+drift+vib)/100); phi=2*np.pi*np.cumsum(f)/R; a=np.clip((T-late)/.22,0,1)**1.5; s=sc*rng.uniform(.95,1.06)
        for k in range(1,int(5200/hz(m))+1):
            fk=hz(m)*k; g=sum(A/(1+((fk-c*s)/(b*1.7))**2) for c,b,A in F)+.012; y+=a*g*k**-.75*np.sin(k*phi+rng.uniform(0,6.28))
        nz=rng.standard_normal(len(T)); y+=a*.05*sum(A*bp(nz,max(60,c*s-b),c*s+b,1) for c,b,A in F)
    return lp(hp(y,110),6500,1)
for m in (55,60,64,67,72,76): put(f'o{m}',env(voices(m),.02,.6),m,-20,(.6,2.6))
# Drums
T=lambda d: np.arange(int(R*d))/R
def kick(): t=T(.34); f=47+118*np.exp(-t*30); x=np.sin(2*np.pi*np.cumsum(f)/R)*np.exp(-t*9.5); c=hp(rng.standard_normal(len(t)),1800)*np.exp(-t*380)*.22; return np.tanh(x*2.1)*.86+c
def clap():
    t=T(.3); x=np.zeros(len(t))
    for k,o in enumerate([0,.010,.019,.030]): i=int(o*R); q=len(t)-i; x[i:]+=rng.standard_normal(q)*np.exp(-t[:q]*(250 if k<3 else 21))*(.7 if k<3 else 1)
    return bp(x,850,5600)*1.4
def snare(): t=T(.3); return (np.sin(2*np.pi*(178+60*np.exp(-t*60))*t)*np.exp(-t*24)*.6+hp(rng.standard_normal(len(t)),1500)*np.exp(-t*19)*.5)
def hat(d,k): t=T(d); return hp(rng.standard_normal(len(t)),7600)*np.exp(-t*k)
put('kick',env(kick(),.0005,.05),None,-13,(0,.15)); put('clap',env(clap()*.8+snare()*.7,.0004,.06),None,-18,(0,.12)); put('hat',env(hat(.06,80),.0004,.015),None,-28,(0,.03)); put('open',env(hat(.22,17),.0004,.06),None,-29,(0,.1))
def shake(): t=T(.11); return bp(rng.standard_normal(len(t)),5200,12000)*np.minimum(t/.03,1)*np.exp(-np.maximum(t-.03,0)*52)
put('shak',env(shake(),.004,.03),None,-30,(0,.08))
x=rd(f'{V}/Percussion/susCymb1-hitstick_fff_rr1.wav'); x=x[onset(x):]; put('crash',env(hp(x,300)[:int(3.4*R)],.001,2.4),None,-24,(0,.5))
x=rd(f'{V}/Percussion/susCymb1-cresc-Short_v1.wav'); e=lp(np.abs(x),12,1); k=int(np.argmax(e)); s=max(0,k-int(2.0*R)); x=x[s:k]; put('rise',env(hp(x,250),.4,.012),None,-22,(1.4,2.0)); print('rise from',s/R,'peak',k/R)
x=rd(f'{V}/Percussion/Timpani/Rolls/Timpani3_Roll_v5_rr1_Sum.wav'); s=onset(x,.1); x=x[s:s+int(1.7*R)]; put('t50',env(x,.02,.05),50.04,-18,(.5,1.5))   # a drum has a note as well: this one's a D
order=[k for k in out if k[0] in 'ph' ],[k for k in out if k[0] not in 'ph' or k in ('hat',)]
order=([k for k in order[0] if k!='hat'],order[1]); idx={}
for f,keys in enumerate(order,1):
    gap=np.zeros(int(.05*R)); click=np.zeros(int(.08*R)); click[int(.03*R):int(.03*R)+6]=[.9,-.9,.9,-.9,.9,-.9]; y=[click]; at=len(click)
    for k in keys: x,m=out[k]; idx[k]=[f,round((at-int(.03*R))/R,5),round(len(x)/R,4)]+([round(m,2)] if m is not None else []); y+=[x,gap]; at+=len(x)+len(gap)
    y=np.concatenate(y); tmp=os.path.join(tempfile.mkdtemp(),f'{f}.wav'); w=wave.open(tmp,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes()); w.close()
    mp3=f'{ROOT}/public/sounds/kiss-{f}.mp3'; os.makedirs(os.path.dirname(mp3),exist_ok=True); subprocess.run(['ffmpeg','-v','error','-y','-i',tmp,'-c:a','libmp3lame','-b:a','72k','-ac','1',mp3],check=True); print(f, f'{len(y)/R:.1f}s', os.path.getsize(mp3))
js=lambda v: '['+', '.join(str(x) if isinstance(x,int) else repr(float(x)) for x in v)+']'
V8=hashlib.md5(b''.join(open(f'{ROOT}/public/sounds/kiss-{f}.mp3','rb').read() for f in (1,2))).hexdigest()[:8]
open(f'{ROOT}/src/lib/kiss/bank.ts','w').write('// Where each recording is in public/sounds/kiss-1.mp3 and kiss-2.mp3: which file, from which second, how long, and which note it is. Made by scripts/kiss-sounds.py.\nexport const BANK: Record<string, readonly [file: 1 | 2, at: number, long: number, midi?: number]> = {'+', '.join(f'{k}:{js(v)}' for k,v in idx.items())+'};\n/** Changes with the files, so a phone can keep them for good (vercel.json) */\nexport const BANK_V = \''+V8+'\';\n'); print(len(idx),'recordings')
