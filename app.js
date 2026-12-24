(async()=>{
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),S=Speicher;
const KAT={sehen:['Sehenswürdigkeiten','#c9341a'],maerkte:['Märkte','#d98200'],essen:['Essen','#b3246b'],bars:['Bars & Nachtleben','#6a35b8'],aktiv:['Aktivitäten','#1f6fd1'],strand:['Strände & Natur','#0b8a6a'],ausflug:['Ausflüge','#5b6b12'],event:['Events','#111827']};
const WAHL={ja:'Will hin',evtl:'Vielleicht',nein:'Eher nicht'},ORTWAHL={jungs:'Jungstrip',zweit:'Zu zweit',aus:'Auslassen'},STUFE={1:'Must-see',2:'Lohnt sich',3:'Wenn Zeit ist'};
const D=await(await fetch('daten.json')).json(),ORT=Object.fromEntries(D.orte.map(o=>[o.id,o]));
let tab='orte',ort=null,kat=null,nur=null,offen=null,neu=null,gruppiert={};
const bildOk=u=>/^https:\/\/(upload|thumb|commons)\.wikimedia\.org\//.test(u||'')||/^data:image\/jpeg;base64,/.test(u||'')?u:'';
const eigene=()=>S.alle('eintrag:').map(e=>{const i=e.inhalt;return{...i,id:e.id,von:e.von,eigen:1,stufe:0,lat:Number(i.lat)||null,lon:Number(i.lon)||null,kat:KAT[i.kat]?i.kat:'aktiv',bild:bildOk(i.bild)}}).filter(i=>ORT[i.ort]);
const alle=()=>[...D.items,...eigene()],find=id=>alle().find(i=>i.id===id);
const stimmen=id=>S.alle('stimme:'+id+':').map(s=>({wer:s.id.slice(('stimme:'+id+':').length),w:s.inhalt})).filter(s=>WAHL[s.w]);
const meine=id=>S.hol('stimme:'+id+':'+S.ich),punkte=i=>stimmen(i.id).reduce((n,s)=>n+({ja:2,evtl:1,nein:-2})[s.w],0);
const km=(a,b)=>{const r=Math.PI/180,x=(b.lon-a.lon)*r*Math.cos((a.lat+b.lat)/2*r),y=(b.lat-a.lat)*r;return Math.hypot(x,y)*6371};
const kmText=d=>d<1?Math.round(d*10)*100+' m':d.toFixed(d<10?1:0).replace('.',',')+' km';
const tagText=t=>new Date(t+'T12:00').toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'numeric'});
let tt;const toast=t=>{$('#toast').textContent=t;clearTimeout(tt);tt=setTimeout(()=>$('#toast').textContent='',3500)};

// ---- Karte ----
const map=L.map('map',{zoomControl:false,attributionControl:true}).setView([12,101],5);
const kacheln=m=>L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(m);kacheln(map);
const pins=L.layerGroup().addTo(map);let blick='';
const pin=(k,g)=>L.divIcon({className:'pin'+(g?' gross':''),iconSize:g?[22,22]:[16,16],html:'',_k:k});
function setzPin(lat,lon,k,g,name,klick){const m=L.marker([lat,lon],{icon:pin(k,g),alt:name,title:name}).addTo(pins);m.getElement()?.style.setProperty('--k',k);const s=document.createElement('span');s.textContent=name;m.bindTooltip(s);m.on('click',klick)}
function karte(){
  pins.clearLayers();const p=[];
  if(ort){for(const i of gefiltert())if(i.lat!=null&&i.lon!=null){setzPin(i.lat,i.lon,KAT[i.kat][1],i.stufe===1,i.name,()=>zeig(i.id));p.push(i)}}
  else for(const o of D.orte){setzPin(o.lat,o.lon,D.abschnitte.find(a=>a.id===o.abschnitt).farbe,false,o.name,()=>geh({ort:o.id}));if(o.abschnitt==='j'||o.abschnitt==='s')p.push(o)}
  const b=ort+'|'+kat+'|'+nur+'|'+tab;if(b===blick)return;blick=b;
  // Weit entfernte Ausflüge sollen den Stadtplan nicht verkleinern
  const o=ORT[ort],nah=o?p.filter(i=>km(i,o)<18):p,z=nah.length>2?nah:p;
  if(z.length)map.fitBounds(z.map(i=>[i.lat,i.lon]),{padding:[34,34],maxZoom:15,animate:false});else if(o)map.setView([o.lat,o.lon],11,{animate:false});
}

// ---- Ansichten ----
const gefiltert=()=>alle().filter(i=>i.ort===ort&&(!kat||i.kat===kat)&&(!nur||(nur==='must'?i.stufe===1:punkte(i)>0))).sort((a,b)=>punkte(b)-punkte(a)||(a.stufe||1.5)-(b.stufe||1.5));
const klein=u=>u.replace('/960px-','/330px-');
const bild=(i,c='bild')=>i.bild?`<img class="${c}" src="${esc(c==='bild'?klein(i.bild):i.bild)}" alt="" loading="lazy">`:c==='bild'?`<span class="bild">${esc(KAT[i.kat][0].split(' ')[0])}</span>`:'';
const karteZeile=i=>{const s=stimmen(i.id),ja=s.filter(x=>x.w==='ja').map(x=>x.wer);return`<button class="eintrag ${S.hol('erledigt:'+i.id)?'weg':''}" data-i="${esc(i.id)}" style="--k:${KAT[i.kat][1]}">${bild(i)}<span>${i.stufe===1?'<span class="must">Must-see</span>':''}<b>${esc(i.name)}</b><span>${esc((i.text||'').split(/(?<=[.!?]) /)[0])}</span><small>${ja.length?esc(ja.join(', '))+(ja.length>1?' wollen hin':' will hin'):esc(i.preis||(i.eigen?'von '+(i.von||'euch'):''))}</small></span></button>`};
const statusText=()=>({lokal:'Speichert nur auf diesem Gerät',verbinden:'Verbinde …',ok:'Mit der Gruppe geteilt',offline:S.offen?`Offline, ${S.offen} Änderung${S.offen>1?'en':''} warten`:'Offline',code:'Gruppencode fehlt'})[S.zustand];
function vOrte(){
  const karteOrt=o=>{const n=alle().filter(i=>i.ort===o.id).length,w=S.hol('ort:'+o.id),b=D.items.find(i=>i.id===o.titelbild)||D.items.find(i=>i.ort===o.id&&i.bild);
    return`<button class="ort ${b?.bild?'foto':''} ${w==='aus'?'weg':''}" data-o="${o.id}">${b?.bild?`<img src="${esc(klein(b.bild))}" alt="" loading="lazy">`:''}<span><b>${esc(o.name)}</b><small>${esc(ORTWAHL[w]||o.datum||(n?n+' Ideen':o.nacht||''))}</small></span></button>`};
  return`<div class="kopf"><h1>Unsere Reise</h1><button class="link" data-a="profil">${esc(S.ich||'Wer bist du?')}</button></div><p class="stand">${statusText()}</p>`+D.abschnitte.map(a=>`<section><h2>${esc(a.name)}</h2><p class="soft">${esc(a.text)}</p><div class="orte">${D.orte.filter(o=>o.abschnitt===a.id).map(karteOrt).join('')}</div></section>`).join('');
}
function vOrt(){
  const o=ORT[ort],da=new Set(alle().filter(i=>i.ort===ort).map(i=>i.kat)),l=gefiltert(),w=S.hol('ort:'+ort);
  return`<button class="zurueck" data-a="zurueck">Alle Orte</button><h1>${esc(o.name)}</h1><p>${esc(o.text)}</p>${o.tipp?`<p class="tipp">${esc(o.tipp)}</p>`:''}
  ${o.fix?'':`<div class="wahl">${Object.entries(ORTWAHL).map(([k,n])=>`<button data-ow="${k}" aria-pressed="${w===k}">${n}</button>`).join('')}</div>`}
  <div class="chips"><button class="chip" data-n="must" aria-pressed="${nur==='must'}">Must-sees</button><button class="chip" data-n="wir" aria-pressed="${nur==='wir'}">Wollen wir</button>${Object.entries(KAT).filter(([k])=>da.has(k)).map(([k,[n,f]])=>`<button class="chip" data-k="${k}" aria-pressed="${kat===k}" style="--k:${f}"><i></i>${n}</button>`).join('')}</div>
  <div>${l.map(karteZeile).join('')||(da.size?'<p>Hier passt gerade nichts zum Filter.</p>':'')}</div>
  ${o.ideen?.length?`<h2 style="margin-top:22px">Erste Ideen</h2><ul>${o.ideen.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}<button class="btn hell" data-a="neu">Etwas hinzufügen</button>`;
}
function reihe(l){const r=[],rest=[...l];let p=rest.shift();while(p){r.push(p);if(!rest.length)break;let b=0;if(p.lat!=null)rest.forEach((x,i)=>{if(x.lat!=null&&(rest[b].lat==null||km(p,x)<km(p,rest[b])))b=i});p=rest.splice(b,1)[0]}return r}
function vPlan(){
  const plan=S.alle('plan:').map(p=>{const x=p.id.slice(5),t=x.slice(0,10);return{t,i:find(x.slice(11))}}).filter(p=>p.i);
  return`<h1>Tagesplan</h1><p class="soft">Öffne einen Eintrag und tippe auf einen Tag. Die Reihenfolge richtet sich danach, was nah beieinander liegt.</p>`+D.tage.map(d=>{const l=reihe(plan.filter(p=>p.t===d.tag).map(p=>p.i));return`<div class="tag"><h3>${tagText(d.tag)}<small>${esc(d.ort)}</small></h3>${d.text?`<p class="soft">${esc(d.text)}</p>`:''}${l.map((i,n)=>`${n&&i.lat!=null&&l[n-1].lat!=null?`<small class="soft">${kmText(km(i,l[n-1]))} Luftlinie</small>`:''}${karteZeile(i)}`).join('')}</div>`}).join('');
}
function vNeu(){
  const n=neu||{};
  return`<h1>Hinzufügen</h1><p class="soft">Name eintippen und suchen. Ort, Bild und Beschreibung kommen automatisch, wenn OpenStreetMap oder Wikipedia etwas kennen.</p>
  <form id="suchform"><label for="nort">Wo?</label><select id="nort">${D.abschnitte.map(a=>`<optgroup label="${esc(a.name)}">${D.orte.filter(o=>o.abschnitt===a.id).map(o=>`<option value="${o.id}" ${o.id===(n.ort||ort||'bangkok')?'selected':''}>${esc(o.name)}</option>`).join('')}</optgroup>`).join('')}</select>
  <label for="nname">Name</label><input id="nname" maxlength="100" required value="${esc(n.name)}" placeholder="z. B. Wat Ratchanatdaram"><button class="btn">Suchen</button></form>
  ${n.fertig?`<form id="neuform" class="vorschau">${n.bild?`<img src="${esc(n.bild)}" alt="">`:''}<p class="soft">${n.bild||n.text?'Gefunden. Passt das? Du kannst alles ändern.':'Kein Bild und keine Beschreibung gefunden. Ergänze einfach, was du weißt.'}</p>
  <label for="nkat">Kategorie</label><select id="nkat">${Object.entries(KAT).map(([k,[x]])=>`<option value="${k}" ${k===n.kat?'selected':''}>${x}</option>`).join('')}</select>
  <label for="ntext">Beschreibung</label><textarea id="ntext" maxlength="1500">${esc(n.text)}</textarea><label for="nlink">Link (optional)</label><input id="nlink" type="url" maxlength="500" value="${esc(n.link)}" placeholder="https://">
  <label for="nfoto">${n.bild?'Anderes Foto':'Eigenes Foto'}</label><input id="nfoto" type="file" accept="image/*"><label>Standort${n.gefunden?'':' (nicht gefunden, bitte auf die Karte tippen)'}</label><div id="minimap"></div><button class="btn">In die Liste</button></form>`:''}`;
}
let mini;
function zeichne(){
  $('#view').innerHTML=tab==='plan'?vPlan():tab==='neu'?vNeu():ort?vOrt():vOrte();
  document.querySelectorAll('#tabs button').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  mini?.remove();mini=null;
  if($('#minimap')){const o=ORT[neu.ort],c=[neu.lat??o.lat,neu.lon??o.lon];mini=L.map('minimap').setView(c,neu.gefunden?15:12);kacheln(mini);let m=neu.lat!=null?L.marker(c,{icon:pin()}).addTo(mini):null;m?.getElement().style.setProperty('--k','#c9341a');
    mini.on('click',e=>{neu.lat=e.latlng.lat;neu.lon=e.latlng.wrap().lng;m?.remove();m=L.marker(e.latlng,{icon:pin()}).addTo(mini);m.getElement().style.setProperty('--k','#c9341a')})}
  karte();
}
// Beim Tippen nicht neu zeichnen, sonst geht die Eingabe verloren
const auffrischen=()=>{if(tab!=='neu'){const y=scrollY,x=$('.chips')?.scrollLeft;zeichne();scrollTo(0,y);if(x&&$('.chips'))$('.chips').scrollLeft=x}if(offen&&!['notiz','pname','pcode'].includes(document.activeElement?.id))(offen==='profil'?profil:()=>zeig(offen,true))()};
function geh(z,merken=true){ort=null;kat=nur=null;tab='orte';Object.assign({},z);if(z.ort)ort=z.ort;if(z.tab)tab=z.tab;schliess(false);if(merken)history.pushState({ort,tab},'');zeichne();scrollTo(0,0)}
addEventListener('popstate',e=>{if(offen){offen=null;$('#sheet').hidden=true;document.body.style.overflow=''}const s=e.state||{};const gleich=(s.ort||null)===ort&&(s.tab||'orte')===tab;if(!gleich){ort=s.ort||null;tab=s.tab||'orte';kat=nur=null;scrollTo(0,0)}zeichne()});
function schliess(zurueck=true){if(!offen)return;if(zurueck)return history.back();offen=null;$('#sheet').hidden=true;document.body.style.overflow=''}
function blatt(id,html,still){const y=$('#sheet').scrollTop;$('#sheet').innerHTML=`<button id="zu" data-a="zu">Schließen</button>${html}`;$('#sheet').hidden=false;document.body.style.overflow='hidden';if(!still){if(!offen)history.pushState({ort,tab,blatt:1},'');$('#sheet').scrollTop=0;$('#zu').focus({preventScroll:true})}else $('#sheet').scrollTop=y;offen=id}

// ---- Detail ----
function zeig(id,still){
  const i=find(id);if(!i)return offen&&schliess();const o=ORT[i.ort],s=stimmen(id),m=meine(id),c=i.credit,g=i.lat!=null?`${i.lat},${i.lon}`:`${i.name} ${o.name}`;
  const gmaps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(i.eigen&&i.lat!=null?g:i.such||`${i.name}, ${o.name}`);
  const nah=i.lat==null?[]:alle().filter(x=>x.id!==id&&x.lat!=null&&x.ort===i.ort).map(x=>[km(i,x),x]).sort((a,b)=>a[0]-b[0]).slice(0,3).filter(x=>x[0]<30);
  blatt(id,`${bild(i,'foto')}<div class="innen">${c?`<p class="quelle">Foto: ${esc(c.von||'Wikimedia Commons')}, <a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.liz||'Lizenz')}</a></p>`:''}
  <p class="soft" style="--k:${KAT[i.kat][1]};margin-top:8px"><i class="punkt"></i>${KAT[i.kat][0]} · ${esc(o.name)}</p><h1>${esc(i.name)}</h1>${STUFE[i.stufe]?`<p><span class="must">${STUFE[i.stufe]}</span></p>`:''}<p>${esc(i.text)}</p>
  ${i.preis||i.zeit?`<dl>${i.preis?`<dt>Preis</dt><dd>${esc(i.preis)}</dd>`:''}${i.zeit?`<dt>Wann</dt><dd>${esc(i.zeit)}</dd>`:''}</dl>`:''}${i.tipp?`<p class="tipp">${esc(i.tipp)}</p>`:''}
  <div class="wahl">${Object.entries(WAHL).map(([k,n])=>`<button data-w="${k}" aria-pressed="${m===k}">${n}</button>`).join('')}</div>${s.length?`<p class="soft">${s.map(x=>`${esc(x.wer)}: ${WAHL[x.w]}`).join(', ')}</p>`:''}
  <a class="btn" href="${esc(gmaps)}" target="_blank" rel="noopener">In Google Maps öffnen</a>${/^https?:\/\//.test(i.link||'')?`<a class="btn hell" href="${esc(i.link)}" target="_blank" rel="noopener">Link öffnen</a>`:''}
  <h3 style="margin-top:24px">Einplanen</h3><div class="chips">${D.tage.map(d=>`<button class="chip" data-t="${d.tag}" aria-pressed="${!!S.hol('plan:'+d.tag+':'+id)}">${tagText(d.tag)}</button>`).join('')}</div>
  <label for="notiz">Notiz für alle</label><textarea id="notiz" maxlength="2000">${esc(S.hol('notiz:'+id))}</textarea><button class="btn hell" data-a="erledigt">${S.hol('erledigt:'+id)?'Doch noch nicht gemacht':'Haben wir gemacht'}</button>
  ${nah.length?`<h3 style="margin-top:24px">In der Nähe</h3>${nah.map(([d,x])=>`<button class="eintrag" data-i="${esc(x.id)}" style="--k:${KAT[x.kat][1]}">${bild(x)}<span><b>${esc(x.name)}</b><small>${kmText(d)} Luftlinie</small></span></button>`).join('')}`:''}
  ${i.ungefaehr?'<p class="quelle">Der Punkt auf der Karte ist nur ungefähr.</p>':''}${i.eigen?'<button class="link" data-a="loeschen">Eintrag löschen</button>':''}</div>`,still);
}
function profil(){blatt('profil',`<div class="innen"><h1>Du und die Gruppe</h1><form id="profilform"><label for="pname">Dein Name</label><input id="pname" maxlength="30" required value="${esc(S.ich)}" autocomplete="given-name">${S.online?`<label for="pcode">Gruppencode</label><input id="pcode" maxlength="80" value="${esc(S.code)}" autocomplete="off" autocapitalize="off">`:''}<button class="btn">Speichern</button></form><p class="stand" style="margin-top:14px">${statusText()}</p>
  <h3 style="margin-top:22px">Auf den Homescreen</h3><p>In Safari auf Teilen tippen, dann auf „Zum Home-Bildschirm“.</p></div>`,offen==='profil')}
const brauchtName=()=>{if(S.ich)return false;toast('Sag kurz, wie du heißt.');profil();return true};

// ---- Automatisch suchen ----
const hole=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw r.status;return r.json()};
const wort=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^a-z0-9]+/).filter(w=>w.length>2);
async function wiki(sp,name,o,pos){
  const q=new URLSearchParams({action:'query',format:'json',formatversion:2,origin:'*',generator:'search',gsrsearch:name+' '+o.name.split(/ und | \(/)[0],gsrlimit:5,prop:'extracts|pageimages|coordinates|info',inprop:'url',exintro:1,explaintext:1,exsentences:3,exlimit:5,piprop:'thumbnail|name',pithumbsize:800,colimit:5});
  const p=(await hole(`https://${sp}.wikipedia.org/w/api.php?${q}`)).query?.pages||[],w=wort(name);
  // Nur Treffer nehmen, deren Titel passt und die in der Gegend liegen
  return p.sort((a,b)=>a.index-b.index).find(x=>{const t=wort(x.title),n=w.filter(y=>t.includes(y)).length,c=x.coordinates?.[0];return n>=Math.ceil(w.length*.6)&&n>0&&(c?km({lat:c.lat,lon:c.lon},pos||o)<(pos?5:120):n===w.length&&t.length<=w.length+2)});
}
async function suche(name,ortId){
  const o=ORT[ortId],n={name,ort:ortId,kat:'aktiv',text:'',bild:'',fertig:1},b=1.2;
  try{const r=await hole('https://nominatim.openstreetmap.org/search?'+new URLSearchParams({q:name,format:'json',limit:1,bounded:1,viewbox:[o.lon-b,o.lat+b,o.lon+b,o.lat-b].join(),'accept-language':'de'}));
    if(r[0]){n.lat=+r[0].lat;n.lon=+r[0].lon;n.gefunden=1;const t=r[0].type,c=r[0].class;n.kat=/restaurant|cafe|fast_food|food/.test(t)?'essen':/bar|pub|nightclub/.test(t)?'bars':/market/.test(t)?'maerkte':/beach|waterfall|peak/.test(t)||c==='natural'?'strand':/museum|attraction|viewpoint|place_of_worship|temple|monument/.test(t)||c==='historic'?'sehen':'aktiv'}}catch{}
  for(const sp of['de','en'])try{const p=await wiki(sp,name,o,n.gefunden?n:null);if(p){n.text||=(p.extract||'').slice(0,700);if(!n.bild&&bildOk(p.thumbnail?.source)){n.bild=p.thumbnail.source;n.credit={von:'Wikimedia Commons',liz:'Quelle und Lizenz',url:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(p.pageimage)}}n.link||=p.fullurl||'';if(!n.gefunden&&p.coordinates){n.lat=p.coordinates[0].lat;n.lon=p.coordinates[0].lon;n.gefunden=1}if(n.text&&n.bild)break}}catch{}
  return n;
}
async function foto(f){const b=await createImageBitmap(f,{imageOrientation:'from-image'}),k=Math.min(1,1000/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);let q=.75,u;do{u=c.toDataURL('image/jpeg',q);q-=.15}while(u.length>450000&&q>.2);if(u.length>450000)throw 0;return u}

// ---- Bedienung ----
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||b.closest('.leaflet-container'))return;const d=b.dataset;
  if(d.tab){if(d.tab==='neu')neu=ort?{ort}:null;return geh({tab:d.tab})}
  if(d.o)return geh({ort:d.o});
  if(d.i)return zeig(d.i);
  if(d.k){kat=kat===d.k?null:d.k;return auffrischen()}if(d.n){nur=nur===d.n?null:d.n;return auffrischen()}
  if(d.ow){if(!brauchtName())S.setz('ort:'+ort,S.hol('ort:'+ort)===d.ow?null:d.ow);return}
  if(d.w){if(!brauchtName())S.setz('stimme:'+offen+':'+S.ich,meine(offen)===d.w?null:d.w);return}
  if(d.t){if(brauchtName())return;const k='plan:'+d.t+':'+offen,x=S.hol(k)?null:1,l=b.parentElement.scrollLeft;S.setz(k,x);const ch=$('#sheet .chips');if(ch)ch.scrollLeft=l;return toast(x?tagText(d.t)+' eingeplant':'Aus dem Plan genommen')}
  if(d.a==='zu')return schliess();if(d.a==='zurueck')return geh({});if(d.a==='profil')return profil();
  if(d.a==='neu'){neu={ort};return geh({tab:'neu'})}
  if(d.a==='erledigt'){if(!brauchtName())S.setz('erledigt:'+offen,S.hol('erledigt:'+offen)?null:1);return}
  if(d.a==='loeschen'){if(b.dataset.sicher){const id=offen;schliess();S.setz(id,null);toast('Gelöscht')}else{b.dataset.sicher=1;b.textContent='Wirklich für alle löschen?'}}
});
let nt;$('#sheet').addEventListener('input',e=>{if(e.target.id!=='notiz')return;const id=offen,v=e.target.value;clearTimeout(nt);nt=setTimeout(()=>S.setz('notiz:'+id,v.trim()?v:null),700)});
document.addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target;
  if(f.id==='profilform'){const n=$('#pname').value.trim().replace(/:/g,'');if(!n)return;S.setzIch(n);if($('#pcode'))await S.setzCode($('#pcode').value);if(S.zustand==='code')return toast('Der Gruppencode stimmt nicht.');toast('');schliess();auffrischen()}
  if(f.id==='suchform'){const n=$('#nname').value.trim(),o=$('#nort').value,b=f.querySelector('.btn');if(!n)return;b.disabled=true;b.textContent='Suche …';neu=await suche(n,o);if(tab==='neu'){zeichne();$('#neuform').scrollIntoView({block:'start'})}}
  if(f.id==='neuform'){if(brauchtName())return;let bildNeu=neu.bild,credit=neu.credit;const d=$('#nfoto').files[0];if(d)try{bildNeu=await foto(d);credit=null}catch{return toast('Das Foto lässt sich nicht verwenden.')}
    const id='eintrag:'+crypto.randomUUID();S.setz(id,{ort:neu.ort,kat:$('#nkat').value,name:neu.name,text:$('#ntext').value.trim(),link:$('#nlink').value.trim(),lat:neu.lat??null,lon:neu.lon??null,bild:bildNeu||'',credit:credit||null});const o=neu.ort;neu=null;geh({ort:o});toast('Hinzugefügt')}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')schliess()});
document.addEventListener('error',e=>{if(e.target.matches?.('img.bild,img.foto,.ort img,.vorschau img'))e.target.style.visibility='hidden'},true);
await S.start(auffrischen);history.replaceState({ort,tab},'');zeichne();if(S.zustand==='code'||!S.ich)profil();
navigator.serviceWorker?.register('sw.js').catch(()=>{});
})();
