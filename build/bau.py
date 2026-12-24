import json,re,os
from items import ITEMS
w=json.load(open('wiki.json'));o=json.load(open('osm.json'));c=json.load(open('commons.json')) if os.path.exists('commons.json') else {}
hand=json.load(open('hand.json'))
TAUSCH={'Tauchen an Koh Haa':'Mu Ko Lanta National Park'}
wahl=json.load(open('wahl.json')) if os.path.exists('wahl.json') else {}
# Von Hand gesetzt, wo die Suche nichts oder das Falsche fand (nur ungefähr)
H={'Bayon und Angkor Thom':(13.4413,103.8587),'Train Night Market Ratchada':(13.7668,100.5695),'Dschungelwanderung mit Guide':(8.9155,98.5285),'Nachtsafari':(8.9130,98.5300),'Tauchen an Koh Haa':(7.4300,98.9000),'Vier-Inseln-Tour':(7.9720,98.8080),'Koh Rok':(7.2150,99.0660),'Emerald Cave (Koh Mook)':(7.3790,99.2870),'Quad-Tour durch die Reisfelder':None,'Klettern in Railay':(8.0125,98.8420),'Thipsamai':(13.7528,100.5048),'Thong Nai Pan':(9.7790,100.0570),'Preah Khan':(13.4620,103.8716),'Psar Chaa (Old Market)':(13.3540,103.8550),'Railay-Aussichtspunkt und Lagune':(8.0080,98.8415),'Tauchen am Sail Rock':(9.9450,99.9900),'Aussichtspunkt Phi Phi':(7.7440,98.7780),'Strandpartys am Loh Dalum':(7.7430,98.7700),'Long Beach':(7.7270,98.7800),'Jungle Experience':(9.7120,100.0280),'Zen Beach':(9.7600,99.9640),'Tempeltour mit dem Tuk-Tuk':None}
EXAKT={'Preah Khan'}
b=lambda u:(u or '').split('?')[0]
def km(a,b): return (((a[0]-b[0])*111)**2+((a[1]-b[1])*109)**2)**.5
ORTE=[
('bangkok','Bangkok','j',13.752,100.501,'14. und 18.–21.01.','Tempel, Streetfood und Nachtleben. Ihr habt hier drei Stopps: den 14., den 18. bis 21. und den Abend des 29.01.','Der 18. bis 21.01. ist Montag bis Donnerstag. Wochenendmärkte klappen also nicht.',1),
('siemreap','Siem Reap und Angkor','j',13.362,103.859,'15.–18.01.','Drei Nächte für die Tempel von Angkor und die Pub Street.','Die Landgrenze zu Thailand war zuletzt geschlossen (Stand Okt. 2026). Plant Hin- und Rückflug.',1),
('phangan','Koh Phangan','j',9.735,100.03,'21.–23.01.','Zwei Nächte rund um die Full Moon Party am 22.01.','',1),
('krabi','Krabi und Railay','s',8.03,98.83,'','Kalkfelsen, Klettern und Inseltouren. Einfachste Basis im Süden, mit eigenem Flughafen.','Bekannt für Natur und Aktivitäten. 2 bis 3 Nächte.',0),
('phiphi','Koh Phi Phi','s',7.74,98.773,'','Dramatische Buchten am Tag, Strandparty in der Nacht.','Bekannt für Strände und Party. 2 Nächte.',0),
('khaosok','Khao Sok','s',8.95,98.65,'','Regenwald und ein See mit schwimmenden Bungalows.','Bekannt für Natur. Liegt zwischen Koh Phangan und Krabi. 2 Nächte.',0),
('phuket','Phuket','s',7.89,98.35,'','Größte Insel mit viel Nachtleben, Altstadt und Touren.','Bekannt für Party und Ausflüge. Viele Flüge nach Bangkok, praktisch für den 29.01.',0),
('lanta','Koh Lanta','s',7.58,99.05,'','Lange, ruhige Strände und eine Insel, die man gut mit dem Roller erkundet.','Bekannt für Strände. 3 Nächte.',0),
('lipe','Koh Lipe','s',6.488,99.303,'','Sehr klares Wasser ganz im Süden, nahe Malaysia.','Bekannt für Strände und Schnorcheln. Weit weg, daher eher 3 Nächte.',0),
('trang','Koh Mook, Kradan und Ngai','s',7.36,99.26,'','Drei kleine Inseln mit weißem Sand und wenig Trubel.','Bekannt für Strände. 3 Nächte.',0),
('yao','Koh Yao Noi','s',8.12,98.61,'','Ruhige Insel mit Reisfeldern mitten in der Phang-Nga-Bucht.','Bekannt für Natur. 2 Nächte.',0),
('similan','Similan-Inseln','s',8.65,97.64,'','Unbewohnte Inseln mit Korallen und Granitfelsen.','Bekannt fürs Tauchen. Als Tagestour ab Khao Lak.',0),
('kohtao','Koh Tao','s',10.095,99.838,'','Kleine Taucherinsel nördlich von Koh Phangan.','Bekannt fürs Tauchen. Für den Tauchschein 3 bis 4 Tage.',0)]
orte=[dict(id=a,name=n,abschnitt=s,lat=la,lon=lo,datum=d,text=t,tipp=p,fix=f) for a,n,s,la,lo,d,t,p,f in ORTE]
alt=json.load(open('alte-orte.json'));ab={'t':'t','l':'l','v':'v','m':'m','p':'p','c':'c'};da={x['id'] for x in orte}
for x in alt:
    if x['st'] in ab and x['id'] not in da: orte.append(dict(id=x['id'],name=x['name'],abschnitt=x['st'],lat=x['lat'],lon=x['lon'],datum='',nacht=x['n']+('' if not x['n'][-1].isdigit() else ' Nacht' if x['n']=='1' else ' Nächte'),text=x['txt'],tipp=x['tip'],fix=0,ideen=x['acts']))
OK={x['id']:x for x in orte};out=[];seen={}
for i in ITEMS:
    n=i['name'];k=re.sub(r'[^a-z0-9]+','-',n.lower().translate(str.maketrans({'ä':'ae','ö':'oe','ü':'ue','ß':'ss'}))).strip('-')[:50]
    p=o.get(i['suche']);u=0
    if n in H: p=H[n];u=0 if n in EXAKT else 1
    q=w.get(TAUSCH.get(n,i['wiki'])) or {}
    e=dict(id=i['ort']+'-'+k,ort=i['ort'],kat=i['kat'],stufe=int(i['stufe']),name=n,text=i['text'],preis=i['preis'],zeit=i['zeit'],tipp=i['tipp'],such=i['suche'],lat=round(p[0],5) if p else None,lon=round(p[1],5) if p else None)
    if u and p: e['ungefaehr']=1
    # wahl: Name -> Index im Commons-Ergebnis, -1 = kein Bild
    if n in hand:
        if hand[n]: e['bild']=hand[n]['bild'];e['credit']=hand[n]['credit']
    elif n in wahl:
        if wahl[n]>=0: x=c[n][wahl[n]];e['bild']=b(x['bild']);e['credit']={'von':x['von'],'liz':x['liz'],'url':x['url']}
    elif q.get('bild'): e['bild']=b(q['bild']);e['credit']=q['credit']
    if re.search(r'^(Tichuca)',n): pass
    assert e['id'] not in seen,e['id'];seen[e['id']]=1
    if p:
        d=km(p,(OK[i['ort']]['lat'],OK[i['ort']]['lon']))
        if d>45: print('weit',n,round(d))
    out.append(e)
T=[('2027-01-13','Anreise','Flug nach Bangkok'),('2027-01-14','Bangkok','Ankunft'),('2027-01-15','Siem Reap','Flug nach Kambodscha'),('2027-01-16','Siem Reap',''),('2027-01-17','Siem Reap',''),('2027-01-18','Bangkok','Flug zurück'),('2027-01-19','Bangkok',''),('2027-01-20','Bangkok',''),('2027-01-21','Koh Phangan','Anreise auf die Insel'),('2027-01-22','Koh Phangan','Full Moon Party'),('2027-01-23','Südthailand','Weiterreise, wahrscheinlich Krabi'),*[(f'2027-01-{d}','Südthailand','') for d in range(24,29)],('2027-01-29','Bangkok','Die Jungs fliegen am 30.01. um 2 Uhr nachts heim'),('2027-01-30','Zu zweit','Süden oder direkt in den Norden')]
A=[('j','Jungstrip','14. bis 29. Januar, diese Stopps stehen.','#c9341a'),('s','Süden, noch offen','Ab dem 23. Januar. Sortiert die Orte nach Jungstrip, zu zweit oder auslassen.','#d98200'),('t','Thailand zu zweit','Ab dem 30. Januar, zum Beispiel der Norden.','#1857b8'),('l','Laos','Vorschlag: Februar.','#1857b8'),('v','Vietnam','Vorschlag: ab Mitte Februar, nach Tet.','#1857b8'),('m','Malaysia und Singapur','Vorschlag: zweite Märzhälfte.','#1857b8'),('p','Philippinen','Allein, Vorschlag: April.','#8a1f86'),('c','China','Zum Abschluss.','#8a1f86')]
json.dump(dict(abschnitte=[dict(zip(('id','name','text','farbe'),a)) for a in A],orte=orte,items=out,tage=[dict(tag=a,ort=b_,text=c_) for a,b_,c_ in T]),open('../daten.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out),'Einträge',len(orte),'Orte, ohne Bild:',sum('bild' not in e for e in out),'ohne Punkt:',[e['name'] for e in out if e['lat'] is None])
