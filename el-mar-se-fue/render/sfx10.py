import numpy as np, wave
SR=44100; D=59; N=int(SR*D); t=np.arange(N)/SR; rng=np.random.default_rng(97)
def lp(x,fc): X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=1/(1+(f/fc)**4); return np.fft.irfft(X,len(x))
def bp(x,lo,hi): X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=(f>lo)&(f<hi); return np.fft.irfft(X,len(x))
def env(a,b,fi=0.3,fo=0.3): return np.clip((t-a)/fi,0,1)*np.clip((b-t)/fo,0,1)
mix=np.zeros(N)
water=lp(rng.standard_normal(N),600); water/=np.abs(water).max(); mix+=water*(env(0,5.4,0.3,0.02)*0.45+env(14.6,54.5,0.4,0.3)*0.4)
wind=bp(rng.standard_normal(N),200,900); wind/=np.abs(wind).max(); mix+=wind*(env(0,4,0.3,0.02)+env(14.6,54.5,0.4,0.3))*0.18
room=lp(rng.standard_normal(N),300); room/=np.abs(room).max(); mix+=room*env(5.4,14.6,0.2,0.2)*0.08
def splash(a,amp,dur=0.35,fc=1800):
    i=int(a*SR); L=int(dur*SR)
    if i+L<N: mix[i:i+L]+=bp(rng.standard_normal(L),300,fc)*np.exp(-np.arange(L)/SR*9)*amp
x=0.2
while x<4: splash(x,0.5); x+=0.42
x=17.0
while x<22.5: splash(x,0.45); x+=0.5
x=42.4
while x<54.5: splash(x,0.25); x+=0.6
for a in [5.9,6.3,6.7,7.1]:
    i=int(a*SR); L=int(0.09*SR); mix[i:i+L]+=lp(rng.standard_normal(L),900)*np.exp(-np.arange(L)/SR*35)*0.4
i=int(15.6*SR); L=int(1.2*SR); mix[i:i+L]+=lp(rng.standard_normal(L),200)*np.exp(-np.arange(L)/SR*3)*0.6
i=int(16.9*SR); L=int(0.5*SR); mix[i:i+L]+=lp(rng.standard_normal(L),180)*np.exp(-np.arange(L)/SR*10)*1.0
def note(f,a,dur,amp):
    i=int(a*SR); L=int(dur*SR); tt=np.arange(L)/SR; v=(np.sin(2*np.pi*f*tt)+0.3*np.sin(4*np.pi*f*tt))*np.exp(-tt*2.2)*amp; mix[i:i+min(L,N-i)]+=v[:min(L,N-i)]
for f,a in [(262,6.0),(330,6.8),(392,7.6),(440,9.0),(392,10.2),(330,11.4),(294,12.6),(262,13.6)]: note(f,a,2.4,0.13)
for f,a in [(294,22.8),(330,24.0),(349,25.2),(330,27.0),(294,29.4),(262,31.2)]: note(f,a,2.4,0.12)
for f,a in [(392,37.8),(494,38.4),(587,39.0)]: note(f,a,2.0,0.12)
drone=(np.sin(2*np.pi*55*t)+0.6*np.sin(2*np.pi*55.7*t)); mix+=drone*env(30,54.5,2,0.2)*0.12
hb=np.zeros(N); x=42.4
while x<54.5:
    bpm=np.interp(x,[42.4,54.5],[90,135])
    for off,amp in [(0,1.0),(0.16,0.7)]:
        i=int((x+off)*SR); L=int(0.22*SR); tt=np.arange(L)/SR
        if i+L<N: hb[i:i+L]+=amp*np.sin(2*np.pi*(48+20*np.exp(-tt*30))*tt)*np.exp(-tt*18)
    x+=60/bpm
mix+=hb*0.6
x=42.6; k=0
while x<54.5:
    i=int(x*SR); L=int(0.04*SR); tt=np.arange(L)/SR; mix[i:i+L]+=0.3*np.sin(2*np.pi*(2400 if k%2==0 else 1700)*tt)*np.exp(-tt*120); x+=0.5; k+=1
i=int(54.5*SR); tt=np.arange(N-i)/SR; mix[i:]+=(np.sin(2*np.pi*(70*np.exp(-tt*1.5)+28)*tt)*np.exp(-tt*1.8))
mix*=1-env(4,5.4,0.02,0.02)
mix/=np.abs(mix).max()*1.05; st=(np.stack([mix,mix],1)*32767).astype('<i2')
with wave.open('sfx10.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(st.tobytes())
print('ok')
