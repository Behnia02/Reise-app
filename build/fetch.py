import json,re,sys,time,urllib.parse,urllib.request,urllib.error,html,unicodedata
from items import ITEMS
UA={'User-Agent':'travel-app-build/1.0 (static trip planner)'}
def get(u):
    for i in range(30):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=25))
        except urllib.error.HTTPError as e:
            if e.code not in(429,503,629): raise
            if e.code==629 and i>2: print('629',e.read()[:300]);return 'STOP'
            time.sleep((30 if e.code==629 else max(3,int(e.headers.get('retry-after') or 3)))+min(i,8))
    print('aufgegeben',u[:90]);return None
def api(host,**k): return get(f'https://{host}/w/api.php?'+urllib.parse.urlencode({'format':'json','formatversion':2,'maxlag':5,**k}))
if sys.argv[1]=='wiki':
    T=sorted({i['wiki'] for i in ITEMS if i['wiki']});out={}
    for a in range(0,len(T),50):
        d=api('en.wikipedia.org',action='query',redirects=1,prop='pageimages|coordinates',piprop='name|thumbnail',pithumbsize=800,pilimit=50,colimit=50,titles='|'.join(T[a:a+50]))
        q=d['query'];m={}
        for k in('normalized','redirects'):
            for r in q.get(k,[]): m[r['from']]=r['to']
        P={p['title']:p for p in q['pages']}
        for t in T[a:a+50]:
            r=t
            while r in m: r=m[r]
            p=P.get(r,{});out[t]={'titel':r,'fehlt':p.get('missing',False),'bild':p.get('thumbnail',{}).get('source'),'datei':p.get('pageimage'),'c':[(c['lat'],c['lon']) for c in p.get('coordinates',[])][:1]}
        time.sleep(3)
    fs=sorted({v['datei'] for v in out.values() if v['datei']});lic={}
    for a in range(0,len(fs),50):
        d=api('commons.wikimedia.org',action='query',prop='imageinfo',iiprop='extmetadata|url',iiextmetadatafilter='Artist|LicenseShortName',titles='|'.join('File:'+f for f in fs[a:a+50]))
        for p in d['query']['pages']:
            if 'imageinfo' not in p: continue
            e=p['imageinfo'][0]['extmetadata'];lic[p['title'][5:].replace(' ','_')]={'von':re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>','',e.get('Artist',{}).get('value','')))).strip()[:80],'liz':e.get('LicenseShortName',{}).get('value',''),'url':p['imageinfo'][0]['descriptionurl']}
        time.sleep(3)
    for v in out.values(): v['credit']=lic.get((v['datei'] or '').replace(' ','_'))
    json.dump(out,open('wiki.json','w'),ensure_ascii=False,indent=1)
    print(len(out),'fehlt',[k for k,v in out.items() if v['fehlt']],'ohne bild',[k for k,v in out.items() if not v['bild']],'ohne credit',[k for k,v in out.items() if v['bild'] and not v['credit']])
else:
    import os
    out=json.load(open('osm.json')) if os.path.exists('osm.json') else {}
    for s in sorted({i['suche'] for i in ITEMS}):
        if out.get(s): continue
        d=get('https://nominatim.openstreetmap.org/search?'+urllib.parse.urlencode({'q':s,'format':'json','limit':1,'countrycodes':'th,kh','accept-language':'en'}))
        if d=='STOP': break
        out[s]=[float(d[0]['lat']),float(d[0]['lon']),d[0]['display_name']] if d else None
        json.dump(out,open('osm.json','w'),ensure_ascii=False,indent=1);time.sleep(1.6)
    print('osm fertig',len(out),'fehlt',[k for k,v in out.items() if not v])
