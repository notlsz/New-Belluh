# The layers of the museum frame and of the cloth over it, from what frame.c drew (`./frame 3040 && ./frame 3040 cloth`), into public/frame.
# is: where it is. The other one is two pictures under each other: how deep the color goes (color-burn, white is not at all), then where it
# shines (screen, black is not at all). shadow: what it throws on the wall, wider than the frame by an eighth on every side.
import numpy as np, os, sys
from PIL import Image, ImageFilter
W,H=3040,3688; KN=.9; OUT=sys.argv[1] if len(sys.argv)>1 else 'public/frame'; os.makedirs(OUT,exist_ok=True); total=0
u8=lambda x: (np.clip(x,0,1)*255+.5).astype(np.uint8)
def fit(x,size): return np.clip(np.asarray(Image.fromarray(x.astype(np.float32)).resize(size,Image.LANCZOS)),0,1)
def filled(x,a): # what's outside takes after the edge, so nothing shows there once it's compressed
    k=[np.asarray(Image.fromarray(u8(v)).filter(ImageFilter.GaussianBlur(9))).astype(np.float32) for v in (x*(a>.5),(a>.5)*1.)]; return np.where(a>.5,x,np.where(k[1]>2,np.clip(k[0]/np.maximum(k[1],1),0,1),x[a>.5].mean()))
def save(im,name,**k):
    global total; im.save(f'{OUT}/{name}.webp',method=6,**k); n=os.path.getsize(f'{OUT}/{name}.webp'); total+=n; print(name,im.size,n)
def mask(a,name,q=80): z=Image.new('L',(a.shape[1],a.shape[0]),0); save(Image.merge('RGBA',(z,z,z,Image.fromarray(u8(a)))),name,quality=1,alpha_quality=q)
def layers(name,deep,sizes):
    p=np.fromfile(f'{name}.f32',np.float32).reshape(H,W,3); s,g,a=p[...,0],p[...,1],p[...,2]; b=1-np.clip((KN-s)*deep,0,.9); l=1-(1-np.clip((s-KN)*.9,0,1))*(1-np.clip(g,0,1)); one=None
    for tag,w,q in sizes:
        size=(w,round(w*H/W)); A=fit(a,size); n=np.maximum(A,1e-3); B=np.where(A>.02,fit(b*a,size)/n,1); L=np.where(A>.02,fit(l*a,size)/n,0); mask(A,f'{tag}-is'); save(Image.fromarray(np.concatenate([u8(filled(B,A)),u8(filled(L,A))],0)),tag,quality=q); one=one if one is not None else A
    return one
layers('cloth',.6,[('cloth',800,74)]); A=layers('frame',.74,[('frame',1080,80),('small',400,80)])
w=280; h=round(w*H/W); px,py=round(w/8),round(h/8); c=np.zeros((h+2*py,w+2*px),np.float32); c[py:py+h,px:px+w]=fit(A,(w,h)); c=np.asarray(Image.fromarray(u8(c)).filter(ImageFilter.GaussianBlur(7))).astype(np.float32)/255*.62+np.asarray(Image.fromarray(u8(c)).filter(ImageFilter.GaussianBlur(17))).astype(np.float32)/255*.38
mask(c*.6,'shadow',100); print(total)
