import numpy as np, wave
SR=44100; D=52; N=int(SR*D); t=np.arange(N)/SR; rng=np.random.default_rng(101)
def lp(x,fc): X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=1/(1+(f/fc)**4); return np.fft.irfft(X,len(x))
def bp(x,lo,hi): X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X*=(f>lo)&(f<hi); return np.fft.irfft(X,len(x))
def env(a,b,fi=0.3,fo=0.3): return np.clip((t-a)/fi,0,1)*np.clip((b-t)/fo,0,1)
mix=np.zeros(N)
water=lp(rng.standard_normal(N),600); water/=np.abs(water).max(); mix+=water*(env(0,4.2,0.3,0.02)*0.3+env(5.6,10.2,0.2,0.3)*0.25+env(33.4,47,0.3,0.3)*0.15)
wind=bp(rng.standard_normal(N),200,900); wind/=np.abs(wind).max(); mix+=wind*(env(0,4.2,0.3,0.02)*0.3+env(5.6,10.2,0.2,0.4)*0.25)
room=lp(rng.standard_normal(N),300); room/=np.abs(room).max(); mix+=room*env(10.2,47,0.3,0.3)*0.09
rain=bp(rng.standard_normal(N),2000,6000); rain/=np.abs(rain).max(); mix+=rain*env(10.2,47,0.3,0.3)*0.05
def knock(a,amp):
    i=int(a*SR); L=int(0.18*SR)
    if i+L<N: tt=np.arange(L)/SR; mix[i:i+L]+=(lp(rng.standard_normal(L),220)+np.sin(2*np.pi*95*tt))*np.exp(-tt*28)*amp
for x in [0.5,0.72,0.94,1.6,1.82,2.04,2.7,2.9,3.1,3.3,3.6]: knock(x,0.9)
i=int(5.7*SR); L=int(1.0*SR); tt=np.arange(L)/SR; mix[i:i+L]+=np.sin(2*np.pi*(180+60*tt)*tt)*np.exp(-tt*3)*0.25
x=6.8
while x<10.0:
    i=int(x*SR); L=int(0.09*SR); mix[i:i+L]+=lp(rng.standard_normal(L),700)*np.exp(-np.arange(L)/SR*35)*0.35; x+=0.28
def note(f,a,dur,amp):
    i=int(a*SR); L=int(dur*SR); tt=np.arange(L)/SR; v=(np.sin(2*np.pi*f*tt)+0.3*np.sin(4*np.pi*f*tt))*np.exp(-tt*2.2)*amp; mix[i:i+min(L,N-i)]+=v[:min(L,N-i)]
for f,a in [(262,10.6),(330,11.6),(392,12.6),(330,14.4),(294,15.6),(262,16.8),(330,19.2),(392,19.8)]: note(f,a,2.4,0.12)
for f,a in [(294,24.8),(262,26.0),(247,27.2),(220,28.6),(196,30.9)]: note(f,a,2.6,0.13)
drone=(np.sin(2*np.pi*55*t)+0.6*np.sin(2*np.pi*55.7*t)); mix+=drone*env(21,47,2,0.2)*0.12
hb=np.zeros(N); x=33.6
while x<47:
    bpm=np.interp(x,[33.6,47],[90,135])
    for off,amp in [(0,1.0),(0.16,0.7)]:
        i=int((x+off)*SR); L=int(0.22*SR); tt=np.arange(L)/SR
        if i+L<N: hb[i:i+L]+=amp*np.sin(2*np.pi*(48+20*np.exp(-tt*30))*tt)*np.exp(-tt*18)
    x+=60/bpm
mix+=hb*0.6
x=33.8; k=0
while x<47:
    i=int(x*SR); L=int(0.04*SR); tt=np.arange(L)/SR; mix[i:i+L]+=0.3*np.sin(2*np.pi*(2400 if k%2==0 else 1700)*tt)*np.exp(-tt*120); x+=0.5; k+=1
i=int(47*SR); tt=np.arange(N-i)/SR; mix[i:]+=(np.sin(2*np.pi*(70*np.exp(-tt*1.5)+28)*tt)*np.exp(-tt*1.8))
mix*=1-env(4.2,5.6,0.02,0.02)
mix/=np.abs(mix).max()*1.05; st=(np.stack([mix,mix],1)*32767).astype('<i2')
with wave.open('sfx11.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(st.tobytes())
print('ok')
