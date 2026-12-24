# "Watch Your Line": an original tune for One Shot. Hushed and watchful: a syncopated rhythm guitar, a creeping bass, and a groove that never quite relaxes.
# python3 tools/song.py out.wav          the song
# python3 tools/song.py out.wav ending   the last few bars, played when he stops. The only place the tension lets go
import sys, numpy as np
from scipy.signal import lfilter, fftconvolve, butter, sosfilt
from scipy.io import wavfile
END=len(sys.argv)>2; SR=44100; BPM=96; B=60/BPM; S16=B/4; BARS=4 if END else 48; rng=np.random.default_rng(9)
N=int((BARS*4*B+5)*SR); L=np.zeros(N); R=np.zeros(N); wL=np.zeros(N); wR=np.zeros(N); f=lambda m:440*2**((m-69)/12)
def lp(x,c,o=2): return sosfilt(butter(o,c,fs=SR,output='sos'),x)
def hp(x,c,o=2): return sosfilt(butter(o,c,'high',fs=SR,output='sos'),x)
def put(x,t,vol,pan=0,wet=.2):
    i=int(max(0,t)*SR); x=x[:max(0,N-i)]*vol; l=np.cos((pan+1)*np.pi/4); r=np.sin((pan+1)*np.pi/4); L[i:i+len(x)]+=x*l; R[i:i+len(x)]+=x*r; wL[i:i+len(x)]+=x*l*wet; wR[i:i+len(x)]+=x*r*wet
def pluck(m,dur,bright=.5,decay=.996):
    p=SR/f(m); D=int(p-.5); fr=p-.5-D; n=int(dur*SR); e=np.zeros(n); b=rng.uniform(-1,1,D); b=lfilter([1-(1-bright)*.8],[1,-(1-bright)*.8],b); b=b-np.roll(b,max(1,int(D*.18)))*.9; e[:min(D,n)]=b[:n]
    a=np.zeros(D+3); a[0]=1; g=decay; a[D]-=g*.5*(1-fr); a[D+1]-=g*.5; a[D+2]-=g*.5*fr; y=lfilter([1],a,e); k=min(n,int(.012*SR)); y[-k:]*=np.linspace(1,0,k); return y/(np.max(np.abs(y))+1e-9)
box=lambda x:hp(x*.75+lp(x,260)*.5,110)
hum=lambda s=.004:rng.normal(0,s)
sw=lambda k:k*S16+(S16*.16 if k%2 else 0) # sixteenths with a slight lilt
# chords: bass note, then guitar strings
CH={'Dm':(38,[57,60,65,69]),'G':(43,[55,59,65,69]),'Bb':(46,[58,62,65,69]),'A7':(45,[57,61,64,67]),'F':(41,[57,60,65,69]),'C':(36,[55,60,64,67]),'Gm':(43,[58,62,65,67]),'D':(38,[57,62,66,69])}
A=['Dm','Dm','G','Dm']; X=['Dm','G','Bb','A7']; O=['F','C','Gm','Dm']; P=['F','C','Bb','A7']
FORM=A+A+X+A+X[:3]+['A7']+O+P+O+A+O+P+A if not END else ['Bb','C','D','D']
OPEN=lambda b:20<=b<32 or 36<=b<44 # the wider sections, for the ocean half
def strum(notes,t,up=False,mute=False,vol=1,ring=.32,pan=-.32):
    for i,m in enumerate(notes[::-1] if up else notes): x=pluck(m,.075 if mute else ring,.62 if not mute else .5,.90 if mute else .9925); put(box(x)*(1 if mute else np.exp(-np.arange(len(x))/SR*5)),t+i*(.006 if up else .008),vol*(.8 if up else 1)*(.55 if mute else 1),pan+i*.05,.10)
    n=int(.03*SR); put(hp(rng.normal(0,1,n),2600)*np.exp(-np.arange(n)/SR*150),t,vol*.055,pan,.1)
# rhythm guitar: * ring, x scratch, . rest. The accents land just off the beat
G1=['*..xX.*x..*xX.*x','*..xX.x*..*xX*.x']; G2=['*.xxX.*x.**xX.*x','*.x*X.*x*.*xX*.*']
def bass(bar,c,nx): # creeps up by half steps, and leans into the next bar early
    r=CH[c][0]; r=r if r>=36 else r+12; n=CH[nx][0]; n=n if n>=36 else n+12
    if OPEN(bar): return [(0,r,.95,3),(3,r,.5,2),(6,r+7 if r<43 else r-5,.7,3),(10,r,.6,3),(14,n-1,.55,2)]
    return [(0,r,1,4),(6,r+3 if c in('Dm','Gm') else r+4,.62,1.6),(8,r+5,.7,1.6),(9,r+6,.5,1),(10,r+7,.8,3),(15,n-1 if n!=r else r-2,.6,1)] if bar%2 else [(0,r,1,3),(3,r,.42,1.5),(6,r+10 if r<40 else r-2,.62,2),(11,r,.6,2),(14,r-2 if r>37 else r+10,.5,1.6)]
def kick(t,v):
    n=int(.24*SR); q=np.arange(n)/SR; put(np.sin(2*np.pi*(50*q+1.5*(1-np.exp(-q*34))))*np.exp(-q*15),t,v,0,.03)
def stick(t,v): n=int(.09*SR); q=np.arange(n)/SR; put((np.sin(2*np.pi*1720*q)*.5+np.sin(2*np.pi*812*q)*.6)*np.exp(-q*70)+hp(rng.normal(0,.3,n),2000)*np.exp(-q*120),t,v,.18,.45)
def shake(t,v,c=6500,pan=.5): n=int(.07*SR); q=np.arange(n)/SR; put(hp(rng.normal(0,1,n),c)*np.exp(-((q-.018)/.014)**2),t,v,pan,.12)
def tamb(t,v): n=int(.16*SR); q=np.arange(n)/SR; put((hp(rng.normal(0,1,n),7000)*.6+sum(np.sin(2*np.pi*h*q) for h in(6120,7430,8810))*.14)*np.exp(-q*24),t,v,-.2,.25)
for bar,c in enumerate(FORM):
    t0=bar*4*B; r,S=CH[c]; nx=FORM[(bar+1)%len(FORM)]
    if END and bar>=2:
        if bar==2: # one slow strum, and at last a major chord
            for i,m in enumerate([38,45,50,57,62,66]): put(box(pluck(m,7.5,.45,.9984)),t0+i*.05,.55,-.3+.12*i,.5)
            x=lp(pluck(38,6,.25,.9982),500); put(x/np.max(np.abs(x)),t0,.45,0,.1); kick(t0,.4)
        else:
            for i,m in enumerate([69,74,78]): put(pluck(m,4,.3,.998),t0+i*.16,.10,.35,.8)
        continue
    pat=(G2 if OPEN(bar) or END else G1)[bar%2]; loud=(.80 if OPEN(bar) or END else .68)
    for k,ch in enumerate(pat):
        if ch=='.': continue
        strum(S[1:] if ch!='X' and k%4 else S,t0+sw(k)+hum(),up=k%2==1,mute=ch in'xX',vol=loud*(1.25 if ch=='X' else 1 if ch=='*' else .8)*rng.uniform(.88,1.1),ring=.42 if k in(0,10) else .24)
    if bar>=2 or END:
        for k,m,v,d in bass(bar,c,nx): x=lp(pluck(m,d*S16+.16,.3,.9945),620); q=np.arange(len(x))/SR; x=x/np.max(np.abs(x))*.6+np.sin(2*np.pi*f(m)*q)*np.exp(-q*3.2)*.55; x[-900:]*=np.linspace(1,0,900); put(x,t0+sw(k)+hum(.003),.36*v,.04,.04)
    if bar>=4 or END:
        for k,v in [(0,.44),(7,.22),(10,.34)]+([(6,.2)] if bar%4==3 else []): kick(t0+sw(k),v)
        for k in (4,12): stick(t0+sw(k)+.004,.16)
        if bar%4==3 and not END: stick(t0+sw(15),.07)
    for k in range(16): shake(t0+sw(k)+hum(.003),(.050 if k%4==2 else .026 if k%2==0 else .015)*(1 if bar>=2 else .7))
    if (OPEN(bar)): 
        for k in (4,12): tamb(t0+sw(k),.10)
    # a low electric with deep, slow tremolo, sliding in from a half step under. It keeps glancing over its shoulder
    if bar>=6 and bar%4 in(1,3) and not END:
        m=S[1]; n=int(3.4*B*SR); q=np.arange(n)/SR; pit=f(m)*2**(-np.exp(-q*9)/12); ph=2*np.pi*np.cumsum(pit)/SR; x=(np.sin(ph)+.35*np.sin(2*ph)+.12*np.sin(3*ph))*np.minimum(1,q*30)*np.exp(-q*1.25)*(.45+.55*np.sin(2*np.pi*(1/(S16*1.5))*q)); put(np.tanh(x*1.6),t0+sw(3),.085,.55,.75)
    # one thin held organ note that rubs against the chord, very quiet
    if not END and 8<=bar<20 or 32<=bar<36:
        m={'Dm':76,'G':76,'Bb':76,'A7':77}.get(c,76); n=int(4*B*SR); q=np.arange(n)/SR; e=np.minimum(1,np.minimum(q*1.5,(q[-1]-q)*4)); put((np.sin(2*np.pi*f(m)*q+.8*np.sin(2*np.pi*5.7*q)*.12)+.3*np.sin(4*np.pi*f(m)*q))*e,t0,.020,-.6,.8)
# the voice: a low, close whistle that says little and leaves gaps. (bar, sixteenth, note, sixteenths)
TUNE=[(8,3,69,3),(8,7,72,2),(8,10,74,5),(9,8,72,2),(9,11,69,5),(10,3,70,3),(10,7,69,2),(10,10,65,6),(11,6,64,3),(11,10,61,6),(12,3,69,3),(12,7,72,2),(12,10,74,3),(12,14,77,4),(13,6,76,2),(13,9,74,6),(15,3,72,2),(15,6,69,2),(15,9,68,1.5),(15,11,67,2),(15,14,65,4),
 (20,2,72,4),(20,7,77,3),(20,11,76,5),(21,3,72,3),(21,7,67,7),(22,2,70,4),(22,7,74,3),(22,11,77,5),(23,3,76,2),(23,6,74,8),(24,2,72,4),(24,7,77,3),(24,11,81,5),(25,3,79,3),(25,7,76,7),(26,2,74,4),(26,7,77,3),(26,11,74,5),(27,3,73,3),(27,7,76,3),(27,11,73,5),(28,2,72,4),(28,7,77,3),(28,11,76,5),(29,3,79,3),(29,7,76,7),(30,2,74,4),(30,7,70,3),(30,11,74,5),(31,2,74,12),
 (34,3,69,3),(34,7,72,2),(34,10,74,5),(35,8,72,2),(35,11,69,5),(36,2,72,4),(36,7,77,3),(36,11,76,5),(37,3,72,3),(37,7,79,7),(38,2,77,4),(38,7,74,3),(38,11,70,5),(39,3,72,2),(39,6,74,8),(40,2,77,4),(40,7,81,3),(40,11,79,5),(41,3,76,3),(41,7,72,7),(42,2,74,4),(42,7,77,8),(43,3,76,3),(43,7,73,8),(44,2,74,10),(46,3,69,3),(46,7,72,2),(46,10,74,8)]
if END: TUNE=[(0,2,74,4),(0,7,77,3),(0,11,74,5),(1,2,72,4),(1,7,76,8),(2,0,78,14),(3,2,74,10)]
n=N; pit=np.zeros(n); amp=np.zeros(n)
for bar,k,m,d in TUNE:
    i=int((bar*4*B+sw(k)+.012)*SR); j=min(n,i+int(d*S16*SR)); pit[i:]=m; e=np.ones(j-i); a=min(len(e)//2,int(.045*SR)); z=min(len(e)//2,int(.11*SR)); e[:a]=np.linspace(0,1,a); e[-z:]=np.linspace(1,0,z); amp[i:j]=np.maximum(amp[i:j],e)
pit[pit==0]=TUNE[0][2]; one=lambda x,s:lfilter([1-np.exp(-1/(SR*s))],[1,-np.exp(-1/(SR*s))],x); c0=pit[0]; pit=one(pit-c0,.032)+c0; hold=one(amp,.22); q=np.arange(n)/SR; ph=2*np.pi*np.cumsum(f(pit+np.sin(2*np.pi*4.8*q)*.13*hold))/SR; amp=lp(amp,16)
put((np.sin(ph)+.14*np.sin(2*ph)+.05*np.sin(3*ph))*amp+hp(lp(rng.normal(0,1,n),3600),1100)*amp*.06,0,.092,-.06,.5)
m=int(1.5*SR); q=np.arange(m)/SR; ir=[hp(lp(rng.normal(0,1,m),3600),240)*np.exp(-q*4.4)*np.minimum(1,q*70) for _ in(0,1)]; L+=fftconvolve(wL,ir[0])[:N]*.034; R+=fftconvolve(wR,ir[1])[:N]*.034
mix=np.stack([L,R],1)[:int((BARS*4*B+(4 if END else 0))*SR)]
if END: k=int(2.5*SR); mix[-k:]*=np.linspace(1,0,k)[:,None]
else: k=int(.01*SR); mix[-k:]*=np.linspace(1,0,k)[:,None] # loops cleanly on the bar line
mix=np.tanh(mix/np.percentile(np.abs(mix),99.85)*.9)*.86; wavfile.write(sys.argv[1],SR,(mix*32767).astype(np.int16)); db=lambda a:round(float(20*np.log10(np.sqrt(np.mean(a**2))+1e-9)),1); w=int(16*B*SR)
print('secs',round(len(mix)/SR,1),'each 4 bars dB',[db(mix[i:i+w]) for i in range(0,len(mix)-w//2,w)],'peak',round(float(np.abs(mix).max()),2),'forms',len(FORM),BARS)
