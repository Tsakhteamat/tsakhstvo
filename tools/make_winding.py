# Робить sounds/box-winding.flac: чотири оберти ключа, вирівняні клацання, важчий шар знизу, перевантаження.
# Запис: https://freesound.org/people/OrbitalChiller/sounds/171233/ (CC0)
# python make_winding.py запис.wav (моно, 44100) результат.wav, далі ffmpeg у flac.
# Друкує розклад клацань, його треба перенести в CLICKS у js/box-scene.js
import wave,sys,json,numpy as np
w=wave.open(sys.argv[1]); x=np.frombuffer(w.readframes(10**8),'<i2')/32768; r=44100
TURNS=[(1.73,2.44),(3.10,3.82),(4.49,5.26),(5.80,6.58)]; CRANK=.95; LEAD=.05
out=np.zeros(int((LEAD+4*CRANK+.35)*r)); clicks=[]
def fine(a,b):
    d=np.abs(np.diff(x[int(a*r):int(b*r)])); n=22; e=np.array([d[i:i+n].mean() for i in range(0,len(d)-n,n)]); m=e.max(); on=[]
    for i in range(8,len(e)):
        if e[i]>m*.13 and e[i]>e[i-8:i-1].mean()*2.5 and (not on or i-on[-1]>70): on.append(i)
    return [a+i*n/r for i in on]
def biquad(v,hz,gain,q):   # дзвоновий еквалайзер
    A=10**(gain/40); o=2*np.pi*hz/r; al=np.sin(o)/(2*q); b=[1+al*A,-2*np.cos(o),1-al*A]; a=[1+al/A,-2*np.cos(o),1-al/A]
    y=np.zeros_like(v); x1=x2=y1=y2=0.
    for i,s in enumerate(v):
        t=(b[0]*s+b[1]*x1+b[2]*x2-a[1]*y1-a[2]*y2)/a[0]; x2,x1,y2,y1=x1,s,y1,t; y[i]=t
    return y
for k,(a,b) in enumerate(TURNS):
    on=fine(a-.04,b+.06); at0=LEAD+k*CRANK; clicks.append([round(at0-LEAD+t-on[0],3) for t in on])
    for j,t in enumerate(on):
        s=int(t*r)-60; end=int(on[j+1]*r)-60 if j+1<len(on) else s+int(.22*r); hit=x[s:end].copy(); hit/=np.abs(hit).max()
        f=min(300,len(hit)//4); hit[-f:]*=np.linspace(1,0,f); hit[:20]*=np.linspace(0,1,20)
        deep=np.interp(np.arange(int(len(hit)*1.7))/1.7,np.arange(len(hit)),hit)[:int(.075*r)]; deep*=np.exp(-np.arange(len(deep))/(.02*r))   # той самий удар, але нижчий: важче залізо
        low=np.interp(np.arange(int(len(hit)*3.2))/3.2,np.arange(len(hit)),hit)[:int(.05*r)]; low*=np.exp(-np.arange(len(low))/(.012*r))
        p=int((at0+t-on[0])*r); g=.85+.15*(j%3==0)
        for v,m in((hit,1),(deep,.75),(low,.5)): 
            v=v[:len(out)-p]; out[p:p+len(v)]+=v*m*g
out=biquad(out,3300,5,1.1); out=biquad(out,6500,3,1.2); out/=np.abs(out).max()
out=np.tanh(out*4.5); out/=np.abs(out).max(); out*=.8
P=np.abs(np.fft.rfft(out))**2; f=np.fft.rfftfreq(len(out),1/r)
print(json.dumps(clicks)); print('sec %.2f RMS %.1f'%(len(out)/r,20*np.log10(np.sqrt((out**2).mean()))),'смуги',[round(100*P[(f>=a)&(f<b)].sum()/P.sum()) for a,b in((0,500),(500,1500),(1500,3000),(3000,6000),(6000,22050))])
o=wave.open(sys.argv[2],'w'); o.setnchannels(1); o.setsampwidth(2); o.setframerate(r); o.writeframes((out*32767).astype('<i2').tobytes())
