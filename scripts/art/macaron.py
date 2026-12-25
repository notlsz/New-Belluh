# The layers of the macaron, from what macaron.c drew (scripts/art/macaron.c: `./macaron 960 636 4`), into public/macaron.
# is: where it is. The other one is two pictures under each other: how deep the color goes (color-burn, white is not at all),
# then where it shines (screen, black is not at all).
import numpy as np, os, sys
from PIL import Image, ImageFilter
W,H=960,636; P=[np.fromfile(f'p{i}.f32',np.float32).reshape(H,W,3) for i in range(3)]; KN=.9
OUT=sys.argv[1] if len(sys.argv)>1 else 'public/macaron'; os.makedirs(OUT,exist_ok=True); total=0
u8=lambda x: (np.clip(x,0,1)*255+.5).astype(np.uint8)
def fit(x,size): return np.clip(np.asarray(Image.fromarray(x.astype(np.float32)).resize(size,Image.LANCZOS)),0,1)
def filled(x,a): # what's outside takes after the edge, so nothing shows there once it's compressed
    k=[np.asarray(Image.fromarray(u8(v)).filter(ImageFilter.GaussianBlur(9))).astype(np.float32) for v in (x*(a>.5),(a>.5)*1.)]; return np.where(a>.5,x,np.clip(k[0]/np.maximum(k[1],1),0,1))
def save(im,name,**k):
    global total; im.save(f'{OUT}/{name}.webp',method=6,**k); n=os.path.getsize(f'{OUT}/{name}.webp'); total+=n; print(name,im.size,n)
def mask(a,name,size): z=Image.new('L',size,0); save(Image.merge('RGBA',(z,z,z,Image.fromarray(u8(fit(a,size))))),name,quality=1,alpha_quality=70)
def light(b,l,a,name,size): save(Image.fromarray(np.concatenate([u8(fit(filled(b,a),size)),u8(fit(filled(l,a),size))],0)),name,quality=78)
def layers(p): s,g,a=p[...,0],p[...,1],p[...,2]; return a, 1-np.clip((KN-s)*.62,0,.86), 1-(1-np.clip((s-KN)*.9,0,1))*(1-np.clip(g,0,1))
(ta,tb,tl),(ca,_,_),(ba,bb,bl)=map(layers,P); big,small=(840,556),(240,159)
mask(ta,'top-is',big); light(tb,tl,ta,'top',big); mask(ba,'bottom-is',big); light(bb,bl,ba,'bottom',big)
s,g=P[1][...,0:1],P[1][...,1:2]; c=np.array([1,.975,.935],np.float32)*(1-np.clip((KN-s)*.27,0,.5)*np.array([.6,1,1.5],np.float32)); c=c+(1-c)*np.clip(g,0,1)
cream=lambda a,size,name: save(Image.merge('RGBA',[Image.fromarray(u8(fit(x,size))) for x in (*[filled(c[...,i],ca) for i in range(3)],a)]),name,quality=80,alpha_quality=80)
cream(ca,big,'cream')
# The small one is one color, and its cream is only what shows between the shells
show=(1-ta)*(1-ca)*ba; mask(ta+show,'small-is',small); t=ta>.5; light(np.where(t,tb,bb),np.where(t,tl,bl),np.maximum(ta,ba),'small',small); cream(ca*(1-ta),small,'small-cream'); print(total)
