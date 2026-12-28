import os
os.environ['OPENCV_IO_MAX_IMAGE_PIXELS']='1000000000'
import cv2,numpy as np,json,sys
from PIL import Image
from multiprocessing import Pool
Image.MAX_IMAGE_PIXELS=None
import pathlib
HERE=pathlib.Path(__file__).resolve().parent
R=str(HERE/'src')+'/';G=R
sr=np.array(Image.open(R+'sr.tif'));alb=np.array(Image.open(R+'alb.jpg'));bm=np.array(Image.open(R+'world.topo.bathy.200407.3x5400x2700.jpg'))
def polys(f):
    o=[]
    for t in json.load(open(G+f))['features']:
        g=t['geometry']
        if not g: continue
        for p in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
            rs=[np.array(r,float)[:,:2] for r in p];a=rs[0];o.append((a.min(0),a.max(0),rs))
    return o
land=polys('ne_10m_land.geojson');lakes=polys('ne_10m_lakes.geojson')
Y=lambda la:(1-np.log(np.tan(np.pi/4+np.radians(np.clip(la,-85.0511,85.0511))/2))/np.pi)/2
def mask(P,x0,y0,s,n):
    m=np.zeros((n,n),np.uint8);k=n/s
    for a,b,rs in P:
        if (b[0]+180)/360<x0 or (a[0]+180)/360>x0+s or Y(a[1])<y0 or Y(b[1])>y0+s: continue
        q=[np.round(np.stack([((r[:,0]+180)/360-x0)*k,(Y(r[:,1])-y0)*k],1)*16).astype(np.int32) for r in rs]
        cv2.fillPoly(m,q,255,cv2.LINE_AA,4)
    return m
# sea color without land bleeding in: blur sea pixels only, at 5400 wide
h,w=bm.shape[:2];lm=np.zeros((h,w),np.uint8)
for a,b,rs in land: cv2.fillPoly(lm,[np.round(np.stack([(r[:,0]+180)/360*w,(90-r[:,1])/180*h],1)*16).astype(np.int32) for r in rs],255,cv2.LINE_AA,4)
lm=cv2.dilate(lm,np.ones((5,5),np.uint8));wt=(lm<20).astype(np.float32);f=bm.astype(np.float32)*wt[...,None]
sea=bm.astype(np.float32);near=cv2.GaussianBlur(f,(0,0),9)/(cv2.GaussianBlur(wt,(0,0),9)[...,None]+1e-3);sea=np.where(wt[...,None]>0,sea,near);sea=np.clip(sea,0,255).astype(np.uint8)
del f,near
def sheet(a):
    x0,y0,s,n,out=a
    u=(x0+(np.arange(n)+.5)/n*s)%1;v=(y0+(np.arange(n)+.5)/n*s);la=np.degrees(2*np.arctan(np.exp((1-2*v)*np.pi))-np.pi/2)
    def smp(im,i):
        H,W=im.shape[:2];mx=np.repeat((u*W-.5).astype(np.float32)[None],n,0);my=np.repeat(((90-la)/180*H-.5).astype(np.float32)[:,None],n,1)
        return cv2.remap(im,mx,my,i,borderMode=cv2.BORDER_REPLICATE)
    c=smp(alb,cv2.INTER_CUBIC).astype(np.float32);r=smp(sr if n/s>9000 else cv2.resize(sr,(int(n/s),int(n/s/2)),interpolation=cv2.INTER_AREA),cv2.INTER_CUBIC).astype(np.float32)/206
    c=cv2.GaussianBlur(c,(0,0),1.2) if n/s>9000 else c
    g=c.mean(2,keepdims=True);c=(g+(c-g)*.82)*1.02+10      # calmer greens, lifted shadows
    k=np.clip(r,.25,1.3)**1.05;c=c*k[...,None]
    w0=smp(sea,cv2.INTER_LINEAR).astype(np.float32)*np.array([.82,.95,1.0],np.float32)+np.array([4,12,22],np.float32)
    m=mask(land,x0,y0,s,n).astype(np.float32)/255;l=mask(lakes,x0,y0,s,n).astype(np.float32)/255
    m=(m*(1-l))[...,None]
    lk=np.array([24,66,104],np.float32);w1=np.where(l[...,None]>0,lk,w0)
    o=np.clip(c*m+w1*(1-m),0,255).astype(np.uint8)
    Image.fromarray(o).save(out,quality=80,method=4);return os.path.getsize(out)
if __name__=='__main__':
    A=str(HERE.parent.parent/'public'/'trips'/'sat')+'/'
    e=4/3072/8;J=[(0,0,1,4096,A+'base.webp')]+[(x/8-e,y/8-e,1/8+2*e,3080,A+f'{x}-{y}.webp') for y in range(8) for x in range(8)]
    if len(sys.argv)>1: J=[J[0],(4/8,2/8,1/8,3072,A+'4-2.webp')]
    cv2.setNumThreads(1)
    with Pool(2) as p: z=p.map(sheet,J,1)
    print(len(z),sum(z)/1e6,'MB',max(z)/1e6)
