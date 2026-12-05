import numpy as np, wave
SR=44100; D=60; N=int(SR*D); t=np.arange(N)/SR; rng=np.random.default_rng(131)
def lp(x,fc): X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=1/(1+(f/fc)**4); return np.fft.irfft(X,len(x))
def bp(x,lo,hi): X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=(f>lo)&(f<hi); return np.fft.irfft(X,len(x))
def env(a,b,fi=0.3,fo=0.3): return np.clip((t-a)/fi,0,1)*np.clip((b-t)/fo,0,1)
mix=np.zeros(N)
water=lp(rng.standard_normal(N),600); water/=np.abs(water).max(); mix+=water*env(0,55.5,0.3,0.3)*0.35
rainn=bp(rng.standard_normal(N),1500,7000); rainn/=np.abs(rainn).max(); mix+=rainn*env(0,55.5,0.3,0.3)*0.22
wind=bp(rng.standard_normal(N),150,700); wind/=np.abs(wind).max(); mix+=wind*env(0,55.5,0.3,0.3)*0.25
def splash(a,amp,dur=0.35,fc=1800):
    i=int(a*SR); L=int(dur*SR)
    if i+L<N: mix[i:i+L]+=bp(rng.standard_normal(L),300,fc)*np.exp(-np.arange(L)/SR*9)*amp
x=0.2
while x<4.2: splash(x,0.5); x+=0.45
x=13.2
while x<41.6: splash(x,0.4); x+=0.6
x=5.8
while x<13:
    i=int(x*SR); L=int(0.09*SR); mix[i:i+L]+=lp(rng.standard_normal(L),700)*np.exp(-np.arange(L)/SR*35)*0.4; x+=0.27
for a in [9.8,22.5,35.2]:
    i=int(a*SR); L=int(2.0*SR); tt=np.arange(L)/SR; mix[i:i+L]+=lp(rng.standard_normal(L),120)*np.exp(-tt*1.6)*0.9
swirl=lp(rng.standard_normal(N),400)*(0.6+0.4*np.sin(2*np.pi*0.7*t)); swirl/=np.abs(swirl).max(); mix+=swirl*env(32,55.5,1.5,0.3)*0.3
def note(f,a,dur,amp):
    i=int(a*SR); L=int(dur*SR); tt=np.arange(L)/SR; v=(np.sin(2*np.pi*f*tt)+0.3*np.sin(4*np.pi*f*tt))*np.exp(-tt*2.2)*amp; mix[i:i+min(L,N-i)]+=v[:min(L,N-i)]
for f,a in [(294,14.0),(330,15.0),(392,16.0),(440,17.0)]: note(f,a,2.2,0.11)
for f,a in [(392,28.6),(494,29.2),(587,29.8)]: note(f,a,2.0,0.12)
for f,a in [(220,33.4),(208,35.0),(196,37.2),(185,39.0)]: note(f,a,2.6,0.13)
drone=(np.sin(2*np.pi*55*t)+0.6*np.sin(2*np.pi*55.7*t)); mix+=drone*env(21,55.5,2,0.2)*0.12
hb=np.zeros(N); x=41.8
while x<55.5:
    bpm=np.interp(x,[41.8,55.5],[90,135])
    for off,amp in [(0,1.0),(0.16,0.7)]:
        i=int((x+off)*SR); L=int(0.22*SR); tt=np.arange(L)/SR
        if i+L<N: hb[i:i+L]+=amp*np.sin(2*np.pi*(48+20*np.exp(-tt*30))*tt)*np.exp(-tt*18)
    x+=60/bpm
mix+=hb*0.6
x=42.0; k=0
while x<55.5:
    i=int(x*SR); L=int(0.04*SR); tt=np.arange(L)/SR; mix[i:i+L]+=0.3*np.sin(2*np.pi*(2400 if k%2==0 else 1700)*tt)*np.exp(-tt*120); x+=0.5; k+=1
i=int(55.5*SR); tt=np.arange(N-i)/SR; mix[i:]+=(np.sin(2*np.pi*(70*np.exp(-tt*1.5)+28)*tt)*np.exp(-tt*1.8))
mix*=1-env(4.2,5.6,0.02,0.02)
mix/=np.abs(mix).max()*1.05; st=(np.stack([mix,mix],1)*32767).astype('<i2')
with wave.open('sfx13.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(st.tobytes())
print('ok')
