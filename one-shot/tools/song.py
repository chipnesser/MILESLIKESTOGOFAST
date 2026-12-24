# "Easy Does It": an original, laid-back tune for One Shot. Run: python3 tools/song.py out.wav
import sys, os, numpy as np
END=len(sys.argv)>2 # python3 tools/song.py out.wav ending  -> the last few bars, played when he stops
from scipy.signal import lfilter, fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; BPM=86; B=60/BPM; BARS=4 if END else 40; rng=np.random.default_rng(4); N=int((BARS*4*B+4)*SR); L=np.zeros(N); R=np.zeros(N); wetL=np.zeros(N); wetR=np.zeros(N)
f=lambda m:440*2**((m-69)/12)
def put(x,t,vol,pan=0,wet=.2):
    i=int(max(0,t)*SR); x=x[:max(0,N-i)]*vol; l=np.cos((pan+1)*np.pi/4); r=np.sin((pan+1)*np.pi/4)
    L[i:i+len(x)]+=x*l; R[i:i+len(x)]+=x*r; wetL[i:i+len(x)]+=x*l*wet; wetR[i:i+len(x)]+=x*r*wet
def lp(x,c,o=2): return sosfilt(butter(o,c,fs=SR,output='sos'),x)
def hp(x,c,o=2): return sosfilt(butter(o,c,'high',fs=SR,output='sos'),x)
def pluck(m,dur,bright=.5,decay=.996): # a plucked string: a burst of noise going round a short loop
    p=SR/f(m); D=int(p-.5); fr=p-.5-D; n=int(dur*SR); e=np.zeros(n); b=rng.uniform(-1,1,D); b=lfilter([1-(1-bright)*.8],[1,-(1-bright)*.8],b); pk=max(1,int(D*.18)); b=b-np.roll(b,pk)*.9; e[:D]=b
    a=np.zeros(D+3); a[0]=1; g=decay; a[D]-=g*.5*(1-fr); a[D+1]-=g*.5*(1-fr)+g*.5*fr; a[D+2]-=g*.5*fr; y=lfilter([1],a,e); k=int(.02*SR); y[-k:]*=np.linspace(1,0,k); return y/ (np.max(np.abs(y))+1e-9)
def body(x): return x*.7+lp(hp(x,90),240)*.8
def human(s=.007): return rng.normal(0,s)
# chord shapes: bass, then four strings
CH={'G':(43,[55,59,62,67]),'Bm':(47,[54,59,62,66]),'C':(48,[55,60,62,67]),'D':(50,[57,60,62,67]),'Em':(40,[55,59,62,66]),'A':(45,[55,59,61,64]),'Am':(45,[55,60,64,67]),'F':(41,[57,60,64,67])}
FORM=['G','Bm','C','D']*2+['Em','A','C','G']*2+['G','Bm','C','D']*2+['Am','D','F','G']+['C','D','Em','G']+['G','Bm','C','D','Em','A','C','D']
if END: FORM=['C','D','G','G']
PICK=[(0,0,.9),(1,2,.45),(1.5,3,.55),(2,-1,.75),(2.5,1,.42),(3,3,.5),(3.5,2,.4)]
swing=lambda b:b+(.05 if abs(b%1-.5)<.01 else 0)
for bar,c in enumerate(FORM):
    t0=bar*4*B; root,S=CH[c]
    if END and bar>=2: # let the last chord ring: one slow strum, then a high harmonic
        if bar==2:
            for i,m in enumerate([43,50,55,59,62,67]): put(body(pluck(m,7,.4,.9982)),t0+i*.045,.5,-.25+.1*i,.45)
            x=lp(pluck(31+12,6,.25,.998),600); put(x/np.max(np.abs(x)),t0,.4,0,.1)
        else:
            for i,m in enumerate([74,79,86]): put(pluck(m,4,.35,.998),t0+i*.12,.10,.3,.7)
        continue
    for b,s,v in PICK:
        if rng.random()<.1 and b not in(0,2): continue
        m=root+(12 if root<43 and s==-1 else 7 if s==-1 else 0) if s<=0 else S[s]; put(body(pluck(m,2.4,.42,.9965)),t0+swing(b)*B+human(),(.62 if bar<4 else .42)*v,-.32,.22)
    # upright bass from bar 5
    if bar>=4 or END and bar<2:
        for b,m,v in [(0,root,.9),(2.5,root+7 if root<46 else root-5,.55),(3.5,root+(2 if c!='A' else 3),.35)] if bar%2 else [(0,root,.9),(1.5,root,.35),(2,root+7 if root<46 else root-5,.65)]:
            mm=m-12 if m>47 else m; x=lp(pluck(mm,1.1,.25,.9935),700); x=x/np.max(np.abs(x)); n=len(x); x=x*.6+np.sin(2*np.pi*f(mm)*np.arange(n)/SR)*np.exp(-np.arange(n)/SR*2.6)*.5; put(x,t0+swing(b)*B+human(.005),.34*v,.05,.05)
    # brushes, a soft kick and a shaker
    if bar>=4 or END and bar<2:
        for b in (0,2.5) if bar%2 else (0,): n=int(.3*SR); q=np.arange(n)/SR; put(np.sin(2*np.pi*(52*q+18*(1-np.exp(-q*30))/30*3))*np.exp(-q*13),t0+b*B,.42,0,.04)
        for b in (1,3): n=int(.26*SR); q=np.arange(n)/SR; put(hp(lp(rng.normal(0,1,n),5200),900)*np.exp(-q*17)*np.minimum(1,q*160),t0+b*B+.008+human(.004),.10,.1,.35)
    for k in range(8):
        n=int(.11*SR); q=np.arange(n)/SR; put(hp(rng.normal(0,1,n),6200)*np.exp(-((q-.03)/.022)**2),t0+swing(k/2)*B+human(.004),.022 if k%2 else .038,.45,.1)
    # a lazy electric with slow tremolo answers every other bar
    if (bar>=8 or END) and bar%2==0 and not(END and bar>1):
        for i,(b,s) in enumerate([(0,2),(.08,3),(1.5,1),(1.58,2)]): x=lp(pluck(S[s]+12,3.2,.3,.9975),2600); q=np.arange(len(x))/SR; put(x*(.68+.32*np.sin(2*np.pi*5.1*q)),t0+b*B,.13,.5,.5)
# the tune: a round, whistled lead that slides between notes. (bar, beat, note, beats)
TUNE=[(8,1,71,1.5),(8,2.5,74,1.5),(9,.5,73,1),(9,1.5,69,2.5),(10,1,67,1),(10,2,69,1),(10,3,71,1),(11,0,74,3.5),(12,1,76,1.5),(12,2.5,74,1),(12,3.5,71,.5),(13,0,69,3),(14,1,67,1),(14,2,64,1),(14,3,67,1),(15,0,67,3.5),
 (17,1,74,1),(17,2,76,.5),(17,2.5,78,1.5),(18,0,79,2),(18,2,76,2),(19,0,74,1.5),(19,1.5,72,.5),(19,2,69,2),(20,1,71,1.5),(20,2.5,74,1.5),(21,.5,78,1),(21,1.5,74,2.5),(22,1,72,1),(22,2,74,1),(22,3,76,1),(23,0,74,3.5),
 (24,1,72,1),(24,2,76,1),(24,3,79,1),(25,0,78,1.5),(25,1.5,74,2),(26,0,76,1),(26,1,77,1),(26,2,76,1),(26,3,72,1),(27,0,71,3.6),
 (28,1,76,1.5),(28,2.5,74,1.5),(29,.5,73,1),(29,1.5,69,2),(30,0,71,1.5),(30,1.5,74,2),(31,0,67,4),
 (32,1,71,1.5),(32,2.5,74,1.5),(33,.5,78,1),(33,1.5,74,2),(34,1,76,1),(34,2,74,1),(34,3,72,1),(35,0,69,3.5),(36,1,71,1),(36,2,74,1),(36,3,76,1),(37,0,73,3),(38,1,72,1),(38,2,76,1),(38,3,74,1),(39,0,69,3.5)]
if END: TUNE=[(0,0,76,1.5),(0,1.5,74,1),(0,2.5,72,1.5),(1,0,74,1.5),(1,1.5,69,2.3),(2,0,71,4),(3,0,67,2.6)]
n=N; pitch=np.zeros(n); amp=np.zeros(n); 
for bar,b,m,d in TUNE:
    i=int((bar*4+b)*B*SR); j=int((bar*4+b+d)*B*SR); pitch[i:]=m; e=np.ones(j-i); a=int(.07*SR); r=int(.16*SR); e[:a]=np.linspace(0,1,a); e[-r:]=np.linspace(1,0,r); amp[i:j]=np.maximum(amp[i:j],e)
pitch[pitch==0]=71; k=np.exp(-1/(SR*.028)); pitch=lfilter([1-k],[1,-k],pitch-71)+71; q=np.arange(n)/SR; hold=lfilter([1-np.exp(-1/(SR*.25))],[1,-np.exp(-1/(SR*.25))],amp); vib=np.sin(2*np.pi*5.2*q)*.16*hold; ph=2*np.pi*np.cumsum(f(pitch+vib))/SR; amp=lp(amp,14)
lead=(np.sin(ph)+.10*np.sin(2*ph)+.03*np.sin(3*ph))*amp+hp(lp(rng.normal(0,1,n),4200),1400)*amp*.035; put(lead,0,.105,-.08,.55)
# a small warm room
m=int(1.7*SR); q=np.arange(m)/SR; ir=[hp(lp(rng.normal(0,1,m),4200),220)*np.exp(-q*3.6)*np.minimum(1,q*60) for _ in(0,1)]; L+=fftconvolve(wetL,ir[0])[:N]*.034; R+=fftconvolve(wetR,ir[1])[:N]*.034
mix=np.stack([L,R],1); end=int((BARS*4*B+3.2)*SR); mix=mix[:end]; fade=int(2*SR); mix[-fade:]*=np.linspace(1,0,fade)[:,None]; mix=np.tanh(mix/np.percentile(np.abs(mix),99.9)*.85)*.86
wavfile.write(sys.argv[1],SR,(mix*32767).astype(np.int16)); rms=lambda a:20*np.log10(np.sqrt(np.mean(a**2))+1e-9)
print('secs',len(mix)/SR,'by section dB',[round(rms(mix[int(s*4*4*B*SR):int((s+1)*4*4*B*SR)]),1) for s in range(7)],'peak',np.abs(mix).max())
