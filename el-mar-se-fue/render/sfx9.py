import numpy as np, wave
SR=44100; D=53; N=int(SR*D); t=np.arange(N)/SR; rng=np.random.default_rng(91)
def lp(x,fc): X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=1/(1+(f/fc)**4); return np.fft.irfft(X,len(x))
def bp(x,lo,hi): X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=(f>lo)&(f<hi); return np.fft.irfft(X,len(x))
def env(a,b,fi=0.3,fo=0.3): return np.clip((t-a)/fi,0,1)*np.clip((b-t)/fo,0,1)
mix=np.zeros(N)
water=lp(rng.standard_normal(N),600); water/=np.abs(water).max(); mix+=water*env(0,50.5,0.3,0.3)*0.4
wind=bp(rng.standard_normal(N),200,900); wind/=np.abs(wind).max(); mix+=wind*env(0,50.5,0.3,0.3)*0.18
def splash(a,amp,dur=0.35,fc=1800):
    i=int(a*SR); L=int(dur*SR)
    if i+L<N: mix[i:i+L]+=bp(rng.standard_normal(L),300,fc)*np.exp(-np.arange(L)/SR*9)*amp
x=0.2
while x<50.5:
    if not (4<=x<5.4): splash(x, 0.55 if 14<=x<20 else 0.35)
    x+=60/ (70 if 14<=x<20 else 55)
x=0.1
while x<14:
    if not (4<=x<5.4): splash(x+rng.random()*0.2, 0.3*(1-x/16), 0.25, 2500)
    x+=0.45
for a in [20.3,20.9]: splash(a,0.5,0.5,1200)
def note(f,a,dur,amp):
    i=int(a*SR); L=int(dur*SR); tt=np.arange(L)/SR; v=(np.sin(2*np.pi*f*tt)+0.3*np.sin(4*np.pi*f*tt))*np.exp(-tt*2.2)*amp; mix[i:i+min(L,N-i)]+=v[:min(L,N-i)]
for f,a in [(330,5.8),(294,6.6),(262,7.4),(247,8.6),(220,9.6),(247,10.6),(262,11.8),(220,13.0)]: note(f,a,2.4,0.14)
for f,a in [(392,20.6),(494,21.2),(587,21.8)]: note(f,a,2.0,0.12)
for f,a in [(330,31.6),(294,32.4),(262,33.2)]: note(f,a,2.4,0.14)
drone=(np.sin(2*np.pi*55*t)+0.6*np.sin(2*np.pi*55.7*t)); mix+=drone*env(24,50.5,2,0.2)*0.12
hb=np.zeros(N); x=36.5
while x<50.5:
    bpm=np.interp(x,[36.5,50.5],[90,135])
    for off,amp in [(0,1.0),(0.16,0.7)]:
        i=int((x+off)*SR); L=int(0.22*SR); tt=np.arange(L)/SR
        if i+L<N: hb[i:i+L]+=amp*np.sin(2*np.pi*(48+20*np.exp(-tt*30))*tt)*np.exp(-tt*18)
    x+=60/bpm
mix+=hb*0.6
x=36.7; k=0
while x<50.5:
    i=int(x*SR); L=int(0.04*SR); tt=np.arange(L)/SR; mix[i:i+L]+=0.3*np.sin(2*np.pi*(2400 if k%2==0 else 1700)*tt)*np.exp(-tt*120); x+=0.5; k+=1
i=int(50.5*SR); tt=np.arange(N-i)/SR; mix[i:]+=(np.sin(2*np.pi*(70*np.exp(-tt*1.5)+28)*tt)*np.exp(-tt*1.8))
mix*=1-env(4,5.4,0.02,0.02)
mix/=np.abs(mix).max()*1.05; st=(np.stack([mix,mix],1)*32767).astype('<i2')
with wave.open('sfx9.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(st.tobytes())
print('ok')
