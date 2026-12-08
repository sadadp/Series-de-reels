import json
P='videos/honey-myth/plates/'
# (imagen, palabra de inicio, cámara, tarjetas)
S=[('h1',0,'in',[]),('h1',6,'tiltL',[]),
   ('h2',11,'punch',[]),
   ('h3',26,'panL',[{'kind':'stat','color':'y','at':30,'until':40,'num':{'to':0,'from':0},'text':'FOREVER','label':'sealed honey','y':520}]),
   ('h4',41,'in',[]),('h4',46,'tiltR',[{'kind':'stat','color':'b','at':50,'until':60,'num':{'from':0,'to':18,'suf':'%'},'label':'water in honey','y':520}]),
   ('h5',62,'panR',[]),('h5',72,'in',[{'kind':'stat','color':'g','at':74,'until':82,'text':'pH 3–4.5','label':'acidic','y':520}]),
   ('h6',88,'in',[]),('h6',107,'tiltL',[{'kind':'stamp','color':'r','at':111,'until':117,'text':'H₂O₂','label':'natural antiseptic','y':520}]),
   ('h7',118,'tiltR',[]),('h7',135,'in',[{'kind':'stamp','color':'r','at':139,'until':146,'text':'NO SOURCE','y':520}]),
   ('h8',147,'down',[]),('h8',160,'in',[{'kind':'stat','color':'y','at':152,'until':165,'num':{'from':0,'to':5500,'dec':0},'label':'years old · residue only','y':520}]),
   ('h9',181,'punch',[{'kind':'item','color':'b','at':185,'until':189,'text':'LOW WATER','y':520},{'kind':'item','color':'g','at':189,'until':192,'text':'HIGH ACIDITY','y':520},{'kind':'item','color':'y','at':192,'until':198,'text':'NATURAL PEROXIDE','y':520}]),
   ('h10',201,'in',[]),('h10',212,'tiltL',[]),
   ('h11',217,'panR',[]),('h11',220,'out',[])]
# nota: scene con num.to==0 usa 'text'
sc=[]
for img,w,cam,cards in S:
    sc.append({'img':'/'+P+img+'.png','w':w,'cam':cam,'cards':cards})
json.dump({'title':'Honey myth','highlight':[0,11,36,65,111,185,189,192],'scenes':sc},open('storyboard25.json','w'),ensure_ascii=False,indent=1)
print(len(sc),'escenas')
