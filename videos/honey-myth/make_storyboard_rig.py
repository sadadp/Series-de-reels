import json
E='/videos/honey-myth/env/'
HIP=[0.75,-0.9]; LEGS=dict(legL=[0.3,-0.5],legR=[-0.12,0.36])
def P(w,**k): return dict(w=w,**k)
def base(**k): d=dict(lean=8,headTilt=-7,turn=.45,armL=HIP,armR=[0.35,-0.5],mouth='talk',brows='confident',eyes='dot',jarIn=0,**LEGS); d.update(k); return d
# brazo delantero = lado de la luz (light +1 -> armR; -1 -> armL). Uso 'F' y 'B' y los convierto.
def fb(light,d):
    d=dict(d)
    if 'F' in d or 'B' in d:
        F=d.pop('F',None);B=d.pop('B',None)
        if light>0:
            if F: d['armR']=F
            if B: d['armL']=B
        else:
            if F: d['armL']=F
            if B: d['armR']=B
    return d
JAR=[1.55,1.25]; POINT=[1.35,0.35]; UP=[2.5,0.35]; SHRUG=[0.95,1.35]; CHIN=[0.3,2.65]; FIST=[2.75,0.5]; OUT=[1.6,0.1]; WAG=[1.2,1.3]; HANDS=[2.2,1.0]
S=[]
def sc(img,w,cam,light,x,rim,poses,cards=[],**kw):
    ps=[fb(light,p) for p in poses]; ps[0]=fb(light,{**base(turn=.45*light,lean=8*light,headTilt=-7*light),**ps[0]})
    for p in ps[1:]:
        if 'turn' not in p: pass
    S.append(dict(img=E+img+'.png',w=w,cam=cam,light=light,char=dict(x=x),rim=rim,poses=ps,cards=cards,**kw))
G='#FFC861'
sc('e1',0,'in',1,-0.13,G,[P(0,F=JAR,jarIn=1,mouth='teeth',brows='happy',eyes='wide'),P(5,mouth='smile',brows='confident',eyes='dot')],
   [dict(kind='stat',color='y',at=8,until=11,num=dict(to=3000,sep=1),label='years old?',x=700,y=230)])
sc('e1',11,'punch',1,-0.13,G,[P(11,F=POINT,mouth='talk',brows='confident'),P(14,F=CHIN,brows='doubt',headTilt=4,turn=.2),P(22,F=UP,mouth='shout',brows='scared',eyes='wide')],
   [dict(kind='stamp',color='r',at=24,until=26,text='MYTH?',x=540,y=250,rot=-6)],flash=True)
sc('e2',26,'panL',-1,0.2,'#FFD27A',[P(26,F=CHIN,mouth='serious',brows='doubt'),P(30,F=JAR,jarIn=1,mouth='smile',brows='happy',eyes='happy'),P(34,eyes='dot',brows='confident')],
   [dict(kind='stat',color='y',at=36,until=41,text='FOREVER',label='sealed honey',x=540,y=250)])
sc('e3',41,'in',1,0.22,'#FFE08A',[P(41,F=SHRUG,B=[0.95,1.35],mouth='shout',brows='doubt',eyes='wide'),P(43,F=[0.35,-0.5],B=HIP,mouth='talk',brows='confident',eyes='dot'),P(46,F=UP),
   P(53,F=[0.35,-0.5],B=OUT,mouth='disgust',brows='angry'),P(59,mouth='smile',brows='happy',B=HIP)],
   [dict(kind='stat',color='b',at=50,until=53,num=dict(to=18,suf='%'),label='water',x=540,y=250)])
sc('e4',62,'panR',1,-0.25,'#BFF5FF',[P(62,F=UP,mouth='talk',brows='confident'),P(69,F=POINT,mouth='teeth',brows='happy',eyes='wide'),P(83,F=OUT,mouth='disgust',brows='angry',eyes='dot')],
   [dict(kind='stat',color='g',at=74,until=83,text='pH 3–4.5',label='acidic',x=540,y=250)])
sc('e5',88,'in',1,0.22,G,[P(88,F=HANDS,B=HANDS,mouth='shout',brows='scared',eyes='wide',lean=-4),P(96,F=[0.35,-0.5],B=OUT,mouth='talk',brows='happy',eyes='dot',lean=8),
   P(112,F=WAG,B=HIP,mouth='teeth',brows='confident')],
   [dict(kind='stamp',color='r',at=107,until=112,text='H₂O₂',label='natural antiseptic',x=540,y=250)])
sc('e1',118,'tiltL',1,0.12,G,[P(118,F=SHRUG,B=[0.95,1.35],mouth='talk',brows='doubt'),P(126,F=WAG,B=HIP,mouth='serious',brows='angry'),P(135,F=SHRUG,B=[0.95,1.35],mouth='talk',brows='doubt')],
   [dict(kind='stamp',color='r',at=131,until=135,text='NO SOURCE',x=540,y=250,rot=-5)])
sc('e7',147,'panR',1,-0.22,'#FFE7A0',[P(147,F=OUT,mouth='talk',brows='happy'),P(160,F=POINT),P(166,F=[0.35,-0.5],mouth='disgust',brows='doubt'),P(177,F=UP,mouth='smile',brows='confident')],
   [dict(kind='stat',color='y',at=152,until=160,num=dict(to=5500,sep=1),label='years · residue only',x=540,y=250)])
sc('e2',181,'punch',-1,0.2,'#FFD27A',[P(181,F=UP,mouth='talk',brows='confident'),P(191,F=FIST,mouth='teeth',brows='angry',eyes='wide')],
   [dict(kind='item',color='b',at=185,until=187,text='LOW WATER',x=540,y=250),dict(kind='item',color='g',at=187,until=189,text='HIGH ACIDITY',x=540,y=250),dict(kind='item',color='y',at=189,until=191,text='PEROXIDE',x=540,y=250)])
sc('e8',201,'in',-1,0.22,'#FFD08A',[P(201,F=CHIN,mouth='serious',brows='doubt',headTilt=5),P(212,F=JAR,jarIn=1,mouth='teeth',brows='doubt',eyes='wide',headTilt=-7)])
sc('e1',217,'out',1,-0.13,G,[P(217,F=JAR,jarIn=1,mouth='smile',brows='happy',eyes='happy'),P(220,F=POINT,jarIn=0,mouth='talk',brows='confident',eyes='dot'),P(225,mouth='teeth')])
json.dump(dict(title='Honey myth',highlight=[25,32,50,72,108,125,133,185,187,189,218],scenes=S),open('videos/honey-myth/storyboard_rig.json','w'),ensure_ascii=False,indent=1)
print(len(S),'escenas')
