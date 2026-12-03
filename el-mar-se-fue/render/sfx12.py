import numpy as np, wave
SR=44100; D=54; N=int(SR*D); t=np.arange(N)/SR; rng=np.random.default_rng(113)
def lp(x,fc): X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=1/(1+(f/fc)**4); return np.fft.irfft(X,len(x))
def bp(x,lo,hi): X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=(f>lo)&(f<hi); return np.fft.irfft(X,len(x))
def env(a,b,fi=0.3,fo=0.3): return np.clip((t-a)/fi,0,1)*np.clip((b-t)/fo,0,1)
mix=np.zeros(N)
water=lp(rng.standard_normal(N),600); water/=np.abs(water).max(); mix+=water*env(0,49.5,0.3,0.3)*(0.35+0.15*np.clip((t-14)/22,0,1))
wind=bp(rng.standard_normal(N),200,900); wind/=np.abs(wind).max(); mix+=wind*env(0,49.5,0.3,0.3)*0.2
def splash(a,amp,dur=0.35,fc=1800):
    i=int(a*SR); L=int(dur*SR)
    if i+L<N: mix[i:i+L]+=bp(rng.standard_normal(L),300,fc)*np.exp(-np.arange(L)/SR*9)*amp
x=0.3
while x<4: splash(x,0.45,0.25,2500); x+=0.35
motor=np.sin(2*np.pi*42*t)+0.5*np.sign(np.sin(2*np.pi*21*t)); mix+=lp(motor,300)*env(0,9,0.3,2.5)*0.06
x=25.2
while x<36: splash(x,0.25*(x-25)/11+0.1,0.4,1200); x+=0.8
def note(f,a,dur,amp):
    i=int(a*SR); L=int(dur*SR); tt=np.arange(L)/SR; v=(np.sin(2*np.pi*f*tt)+0.3*np.sin(4*np.pi*f*tt))*np.exp(-tt*2.2)*amp; mix[i:i+min(L,N-i)]+=v[:min(L,N-i)]
for f,a in [(330,9.4),(294,10.4),(262,11.4),(247,12.6)]: note(f,a,2.4,0.12)
for f,a in [(262,14.4),(294,15.6),(330,16.8),(294,18.0),(262,20.0),(330,21.2),(392,22.4)]: note(f,a,2.6,0.12)
for f,a in [(392,25.6),(494,26.2),(587,26.8),(659,31.2),(587,32.4),(523,33.6)]: note(f,a,2.2,0.12)
drone=(np.sin(2*np.pi*55*t)+0.6*np.sin(2*np.pi*55.7*t)); mix+=drone*env(14,49.5,2,0.2)*0.11
hb=np.zeros(N); x=36.2
while x<49.5:
    bpm=np.interp(x,[36.2,49.5],[90,135])
    for off,amp in [(0,1.0),(0.16,0.7)]:
        i=int((x+off)*SR); L=int(0.22*SR); tt=np.arange(L)/SR
        if i+L<N: hb[i:i+L]+=amp*np.sin(2*np.pi*(48+20*np.exp(-tt*30))*tt)*np.exp(-tt*18)
    x+=60/bpm
mix+=hb*0.6
x=36.4; k=0
while x<49.5:
    i=int(x*SR); L=int(0.04*SR); tt=np.arange(L)/SR; mix[i:i+L]+=0.3*np.sin(2*np.pi*(2400 if k%2==0 else 1700)*tt)*np.exp(-tt*120); x+=0.5; k+=1
i=int(49.5*SR); tt=np.arange(N-i)/SR; mix[i:]+=(np.sin(2*np.pi*(70*np.exp(-tt*1.5)+28)*tt)*np.exp(-tt*1.8))
mix*=1-env(4,5.4,0.02,0.02)
mix/=np.abs(mix).max()*1.05; st=(np.stack([mix,mix],1)*32767).astype('<i2')
with wave.open('sfx12.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(st.tobytes())
print('ok')
