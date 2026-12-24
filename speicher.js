// Gemeinsamer Speicher: sofort lokal (IndexedDB), danach Abgleich mit Supabase.
// Jeder Datensatz: id, inhalt (JSON oder null = gelöscht), von
const Speicher=(()=>{
  const C=window.CONFIG||{},online=!!(C.url&&C.key);
  let daten={},offen={},stand='',code='',ich='',laeuft=null,horcher=()=>{},db,zustand=online?'verbinden':'lokal';
  const kv=(modus,fn)=>new Promise((ok,nein)=>{const t=db.transaction('kv',modus),r=fn(t.objectStore('kv'));t.oncomplete=()=>ok(r.result);t.onerror=()=>nein(t.error)});
  const lies=k=>db?kv('readonly',s=>s.get(k)).catch(()=>undefined):undefined,schreib=(k,v)=>db?kv('readwrite',s=>s.put(v,k)).catch(()=>{}):undefined;
  const sichern=()=>Promise.all([schreib('daten',daten),schreib('offen',offen),schreib('stand',stand)]);
  const melde=z=>{if(z)zustand=z;horcher()};
  const ruf=(pfad,opt={})=>fetch(C.url.replace(/\/$/,'')+'/rest/v1/'+pfad,{...opt,signal:AbortSignal.timeout(20000),headers:{apikey:C.key,'x-reise-code':code,'Content-Type':'application/json',...opt.headers}});
  async function abgleich(){
    if(!online)return;if(!code)return melde('code');if(laeuft)return laeuft;
    return laeuft=(async()=>{
      try{
        const p=await ruf('rpc/code_ok',{method:'POST',body:'{}'});if(!p.ok)throw p.status;
        if(await p.json()!==true)return melde('code');
        const ids=Object.keys(offen);
        for(let i=0;i<ids.length;i+=20){
          const teil=ids.slice(i,i+20),rev=teil.map(k=>offen[k]);
          const r=await ruf('daten?on_conflict=id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(teil.map(id=>({id,inhalt:daten[id]?.inhalt??null,von:daten[id]?.von||ich})))});
          if(!r.ok)throw r.status;teil.forEach((k,j)=>{if(offen[k]===rev[j])delete offen[k]});
        }
        // Etwas überlappend lesen, damit gleichzeitige Änderungen nicht verloren gehen
        const seit=stand?new Date(Date.parse(stand)-15000).toISOString():'1970-01-01T00:00:00Z';
        for(let ab=0;;ab+=500){
          const r=await ruf(`daten?select=id,inhalt,von,geaendert&geaendert=gte.${encodeURIComponent(seit)}&order=geaendert.asc,id.asc&limit=500&offset=${ab}`);if(!r.ok)throw r.status;
          const l=await r.json();for(const d of l){if(!offen[d.id])daten[d.id]={inhalt:d.inhalt,von:d.von};if(d.geaendert>stand)stand=d.geaendert}
          if(l.length<500)break;
        }
        await sichern();melde('ok');
      }catch(e){melde('offline')}
    })().finally(()=>{laeuft=null;if(zustand==='ok'&&Object.keys(offen).length)abgleich()});
  }
  return{
    online,get zustand(){return zustand},get offen(){return Object.keys(offen).length},get ich(){return ich},get code(){return code},abgleich,
    async start(fn){
      db=await new Promise(ok=>{try{const r=indexedDB.open('reise',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)}catch{ok(null)}});
      daten=await lies('daten')||{};offen=await lies('offen')||{};stand=await lies('stand')||'';ich=await lies('ich')||'';
      const ausLink=new URLSearchParams(location.hash.slice(1)).get('code');code=ausLink||await lies('code')||'';if(ausLink)schreib('code',ausLink);
      horcher=fn;abgleich();setInterval(()=>document.visibilityState==='visible'&&abgleich(),20000);
      document.addEventListener('visibilitychange',()=>document.visibilityState==='visible'&&abgleich());addEventListener('online',abgleich);
    },
    hol:id=>daten[id]?.inhalt??null,von:id=>daten[id]?.von||'',
    alle:pre=>Object.entries(daten).filter(([k,v])=>k.startsWith(pre)&&v.inhalt!==null).map(([k,v])=>({id:k,...v})),
    setz(id,inhalt){daten[id]={inhalt,von:ich};offen[id]=(offen[id]||0)+1;sichern();horcher();abgleich()},
    setzIch(n){ich=n;schreib('ich',n)},setzCode(c){code=c.trim();schreib('code',code);stand='';return abgleich()}
  };
})();
