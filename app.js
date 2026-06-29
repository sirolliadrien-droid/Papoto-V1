const pointNames=[['Accroche gauche','Point 1 · H/V distance'],['Point 2','≈ 25 %'],['Milieu','Point 3'],['Point 4','≈ 75 %'],['Accroche droite','Point 5 · H/V distance']];
const armements=['triangle','drapeau','chat 1 circuit','nappe / trianon','sapin / tonneau','danube','nappe 2 circuits','chat 2 circuits'];
let POSE_TABLE={temps:[],params:[],tensions:[],rows:[],source:'',line:'',cable:''};
const table=document.getElementById('measureTable'); const dots=[...document.querySelectorAll('.dot')]; const statusEl=document.getElementById('status'); const calcBtn=document.getElementById('calcBtn'); let deferredPrompt;
function n(v){ if(v===undefined||v===null||String(v).trim()==='') return NaN; return Number(String(v).trim().replace(',','.')); }
function fmt(v,d=3){ return Number.isFinite(v)?v.toLocaleString('fr-FR',{maximumFractionDigits:d,minimumFractionDigits:d}):'—'; }
function asinh(x){return Math.log(x+Math.sqrt(x*x+1));}
function selectedCable(){ return CABLES[Number(document.getElementById('cableSelect').value)||0] || CABLES[0]; }
function selectedMass(){ const c=selectedCable(); return document.getElementById('massMode').value==='graisse' ? c.masseGraisse : c.masseNonGraisse; }
function tempCorrigee(){ const t=n(document.getElementById('temperature').value); const c=selectedCable(); return Number.isFinite(t)&&Number.isFinite(c.correctionT) ? t - Math.abs(c.correctionT) : NaN; }
function getInputs(){ const pts=[]; for(let i=0;i<5;i++) pts.push({h:n(document.getElementById(`h${i}`).value),v:n(document.getElementById(`v${i}`).value)}); return {pts,span:n(document.getElementById('span').value),theo:n(document.getElementById('theo').value),fth:n(document.getElementById('flecheTheo').value)}; }
function validH(h){return Number.isFinite(h)&&h>=0&&h<400;} function validV(v){return Number.isFinite(v)&&v>=10&&v<=180;} function validPoint(p){return validH(p.h)&&validV(p.v);}
function tolForSpan(s){ if(!Number.isFinite(s)) return null; if(s>=150&&s<=250) return {plus:6,minus:-4,label:'+6 % / -4 %'}; if(s<=350) return {plus:4.5,minus:-4,label:'+4,5 % / -4 %'}; if(s<=450) return {plus:3,minus:-4,label:'+3 % / -4 %'}; if(s<=600) return {plus:2.5,minus:-4,label:'+2,5 % / -4 %'}; return {plus:2,minus:-4,label:'+2 % / -4 %'}; }
function buildRows(){ table.innerHTML=pointNames.map((p,i)=>`<div class="row" id="row${i}"><div class="row-title"><strong>${p[0]}</strong><small>${p[1]}</small></div><label>H gon<input id="h${i}" inputmode="decimal" placeholder="0,0000"></label><label>V gon<input id="v${i}" inputmode="decimal" placeholder="100,0000"></label><div class="check" id="c${i}">○</div></div>`).join(''); table.querySelectorAll('input').forEach(inp=>inp.addEventListener('input',refresh)); }
function refresh(){ const {pts,span}=getInputs(); let count=0; const warns=[]; pts.forEach((p,i)=>{ const hOK=validH(p.h), vOK=validV(p.v), ok=hOK&&vOK; count+=ok?1:0; dots[i].classList.toggle('hok',hOK); dots[i].classList.toggle('vok',vOK); document.getElementById(`c${i}`).classList.toggle('ok',ok); document.getElementById(`c${i}`).textContent=ok?'✓':'○'; document.getElementById(`h${i}`).classList.toggle('invalid',Number.isFinite(p.h)&&!hOK); document.getElementById(`v${i}`).classList.toggle('invalid',Number.isFinite(p.v)&&!vOK); if(Number.isFinite(p.v)&&!vOK) warns.push({type:'bad',txt:`Point ${i+1} : V incohérent, valeur admise 10 à 180 gon.`}); });
 if(validH(pts[0].h)&&validH(pts[4].h)){ if(!(pts[0].h<pts[4].h)) warns.push({type:'bad',txt:'H accroche gauche doit être inférieur au H accroche droite.'}); for(let i=1;i<4;i++){ if(validH(pts[i].h)&&!(pts[i].h>pts[0].h&&pts[i].h<pts[4].h)) warns.push({type:'bad',txt:`Point ${i+1} : H doit être entre l’accroche gauche et droite.`}); } for(let i=1;i<5;i++){ if(validH(pts[i-1].h)&&validH(pts[i].h)&&pts[i].h<=pts[i-1].h) warns.push({type:'warn',txt:`Progression H incohérente entre les points ${i} et ${i+1}.`}); }}
 const tol=tolForSpan(span); document.getElementById('tolRead').value=tol?tol.label:'Portée non renseignée'; const spanTheo=n(document.getElementById('spanTheo')?.value); if(Number.isFinite(span)&&Number.isFinite(spanTheo)){const e=span-spanTheo; if(Math.abs(e)>3) warns.push({type:'bad',txt:`Distance mesurée incohérente avec la théorique : écart ${fmt(e,2)} m.`}); else if(Math.abs(e)>1) warns.push({type:'warn',txt:`Distance mesurée à vérifier : écart ${fmt(e,2)} m avec la théorique.`});} const all=count===5 && Number.isFinite(span)&&span>0 && !warns.some(w=>w.type==='bad'); statusEl.textContent=`${count}/5 validés`; statusEl.className='pill '+(all?'good':'warn'); calcBtn.disabled=!all; document.getElementById('warnings').innerHTML=warns.map(w=>`<div class="${w.type==='bad'?'bad-line':'warn-line'}">⚠️ ${w.txt}</div>`).join(''); }

function gonToRad(g){ return g*Math.PI/200; }
function calcAccrochageDistance(){
  const pts=getInputs().pts;
  const dg=n(document.getElementById('distG')?.value);
  const dd=n(document.getElementById('distD')?.value);
  const out=document.getElementById('distanceResult');
  const use=document.getElementById('useDistanceBtn');
  const pill=document.getElementById('distModePill');
  if(use) use.disabled=true;
  window.lastDistanceCalc=NaN;
  if(!validPoint(pts[0]) || !validPoint(pts[4])){
    if(out) out.innerHTML='Distance calculée : —<br><small>Renseigne d’abord H/V des points 1 et 5.</small>';
    if(pill){pill.textContent='H/V manquants'; pill.className='pill bad';}
    return NaN;
  }
  if(!Number.isFinite(dg)||dg<=0||!Number.isFinite(dd)||dd<=0){
    if(out) out.innerHTML='Distance calculée : —<br><small>Renseigne les deux distances tachéomètre.</small>';
    if(pill){pill.textContent='Optionnel'; pill.className='pill warn';}
    return NaN;
  }
  function polar(D,H,V){
    // V en gon de type zénithal : 100 gon = horizontal.
    const hr=gonToRad(H), vr=gonToRad(V);
    const horiz=D*Math.sin(vr);
    return {x:horiz*Math.cos(hr), y:horiz*Math.sin(hr), z:D*Math.cos(vr)};
  }
  const a=polar(dg,pts[0].h,pts[0].v), b=polar(dd,pts[4].h,pts[4].v);
  const dist=Math.sqrt((b.x-a.x)**2+(b.y-a.y)**2+(b.z-a.z)**2);
  const theo=n(document.getElementById('spanTheo')?.value);
  const ecart=Number.isFinite(theo)?dist-theo:NaN;
  let cls='good', txt='Distance cohérente';
  if(Number.isFinite(ecart) && Math.abs(ecart)>3){cls='bad';txt='Écart important avec le tableau de pose';}
  else if(Number.isFinite(ecart) && Math.abs(ecart)>1){cls='warn';txt='À vérifier';}
  if(out) out.innerHTML=`<strong>Distance calculée : ${fmt(dist,2)} m</strong>${Number.isFinite(ecart)?`<br>Théorique : ${fmt(theo,2)} m · écart : ${fmt(ecart,2)} m`:''}<br><span class="${cls==='bad'?'bad-line':cls==='warn'?'warn-line':'ok-line'}">${txt}</span>`;
  if(pill){pill.textContent=txt; pill.className='pill '+cls;}
  if(use) use.disabled=false;
  window.lastDistanceCalc=dist;
  return dist;
}
function useCalculatedDistance(){
  const d=Number.isFinite(window.lastDistanceCalc)?window.lastDistanceCalc:calcAccrochageDistance();
  if(Number.isFinite(d)){
    document.getElementById('span').value=fmt(d,2);
    refresh();
  }
}

function papotoExact(pts,A){ const Pi=Math.PI, para=[NaN,NaN,NaN], fleche=[NaN,NaN,NaN], FI=[0,0,0]; for(let kk=2;kk<=4;kk++){let AP1=pts[0].h,AP2=pts[4].h,VP1=pts[0].v,VP2=pts[4].v,AV1,AV2,VV1,VV2;if(kk===4){AV1=pts[kk-3].h;AV2=pts[kk-1].h;VV1=pts[kk-3].v;VV2=pts[kk-1].v;}else{AV1=pts[kk-1].h;AV2=pts[kk].h;VV1=pts[kk-1].v;VV2=pts[kk].v;} if(AP1!==0){const alpha0=AP1;AP1=0;AP2-=alpha0;if(AP2<0)AP2+=400;AV1-=alpha0;if(AV1<0)AV1+=400;AV2-=alpha0;if(AV2<0)AV2+=400;} const alpha=AP2;let alpha1=AV1,alpha2=AV2;if(alpha1>=alpha2){[alpha1,alpha2]=[alpha2,alpha1];[VV1,VV2]=[VV2,VV1];} VP1=100-VP1;VP2=100-VP2;VV1=100-VV1;VV2=100-VV2;let fin=false,j=0,i=1,niter=2,mu=NaN,h=NaN;for(let guard=0;guard<2000&&!fin&&!FI[kk-2];guard++){const ss=(200-alpha)/(2**i);j=2*j+((-1)**niter);const a1=200-(j*ss+alpha);const B3=200-(a1+alpha);const sinAlpha=Math.sin(alpha*Pi/200);if(Math.abs(sinAlpha)<1e-12){FI[kk-2]=1;break;} const D1=A*(Math.sin(B3*Pi/200)/sinAlpha);const D2=A*Math.cos(B3*Pi/200)+D1*Math.cos(alpha*Pi/200);if(D1>10&&D2>10){const ZP1=100+D1*Math.tan(VP1*Pi/200);const ZP2=100+D2*Math.tan(VP2*Pi/200);h=ZP2-ZP1;const B=Math.sqrt(A*A+h*h);const b2=200-(a1+alpha1);const DD1=D1*(Math.sin(a1*Pi/200)/Math.sin(b2*Pi/200));const AA1=D1*Math.cos(a1*Pi/200)+DD1*Math.cos(b2*Pi/200);const B4=200-(a1+alpha2);const DD2=D1*(Math.sin(a1*Pi/200)/Math.sin(B4*Pi/200));const a2=D1*Math.cos(a1*Pi/200)+DD2*Math.cos(B4*Pi/200);const ZV1=100+DD1*Math.tan(VV1*Pi/200);const ZV2=100+DD2*Math.tan(VV2*Pi/200);const F1=Math.abs((ZP2-ZP1)*AA1/A+ZP1-ZV1);const F2=Math.abs((ZP2-ZP1)*a2/A+ZP1-ZV2);let X=AA1,FR=F1;mu=X*(A-X)*B/(2*A*FR);let arret=false;for(let guard2=0;guard2<2000&&!arret;guard2++){const AA=A/2-mu*asinh(h/(2*mu*Math.sinh(A/(2*mu))));const F=X*(h/A)-mu*Math.cosh((X-AA)/mu)+mu*Math.cosh(AA/mu);if(!Number.isFinite(F)||!Number.isFinite(mu)||Math.abs(F)<1e-12){FI[kk-2]=1;break;} if(Math.abs(F-FR)>=0.001)mu=mu+X*(A-X)*(B/2/A)*((1/FR)-(1/F));if(Math.abs(F-FR)<0.001)arret=true;} if(FI[kk-2])break;X=a2;const AA=A/2-mu*asinh(h/(2*mu*Math.sinh(A/(2*mu))));const F=X*(h/A)-mu*Math.cosh((X-AA)/mu)+mu*Math.cosh(AA/mu);if(Math.abs(F-F2)<0.001)fin=true;if(F>F2)niter=2;else niter=1;i++;}else FI[kk-2]=1;} if(!fin||FI[kk-2]||!Number.isFinite(mu)){FI[kk-2]=1;continue;} const X=A/2,AA=A/2-mu*asinh(h/(2*mu*Math.sinh(A/(2*mu))));const F=X*(h/A)-mu*Math.cosh((X-AA)/mu)+mu*Math.cosh(AA/mu);para[kk-2]=mu;fleche[kk-2]=F;} if(FI.some(v=>v===1))return{ok:false,para,fleche,error:'Pas de solution sur une des 3 combinaisons'};const parametre=(para[0]+para[1]+para[2])/3;const flechemoy=(fleche[0]+fleche[1]+fleche[2])/3;return{ok:true,para,fleche,parametre,flechemoy};}

function setupSignatureCanvas(id){
 const cv=document.getElementById(id); if(!cv) return; const ctx=cv.getContext('2d'); let drawing=false, last=null;
 function pos(e){ const r=cv.getBoundingClientRect(); const t=e.touches?e.touches[0]:e; return {x:(t.clientX-r.left)*cv.width/r.width,y:(t.clientY-r.top)*cv.height/r.height}; }
 function start(e){ drawing=true; last=pos(e); e.preventDefault(); }
 function move(e){ if(!drawing) return; const p=pos(e); ctx.strokeStyle='#111827'; ctx.lineWidth=3; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(last.x,last.y); ctx.lineTo(p.x,p.y); ctx.stroke(); last=p; e.preventDefault(); }
 function end(){ drawing=false; last=null; }
 cv.addEventListener('pointerdown',start); cv.addEventListener('pointermove',move); window.addEventListener('pointerup',end);
 cv.addEventListener('touchstart',start,{passive:false}); cv.addEventListener('touchmove',move,{passive:false}); window.addEventListener('touchend',end);
}
function clearSignature(id){ const cv=document.getElementById(id); if(cv) cv.getContext('2d').clearRect(0,0,cv.width,cv.height); }
function canvasData(id){ const cv=document.getElementById(id); return cv?cv.toDataURL('image/png'):''; }


function nearestIndex(arr,value){ if(!arr.length||!Number.isFinite(value)) return -1; let best=0,dist=Infinity; arr.forEach((v,i)=>{const d=Math.abs(v-value); if(d<dist){dist=d;best=i;}}); return best; }
function findCableIndexByName(name){
  if(!name) return -1;
  const clean=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9.]+/g,' ').trim();
  const target=clean(name);
  let idx=CABLES.findIndex(c=>clean(c.nom)===target);
  if(idx>=0) return idx;
  return CABLES.findIndex(c=>target.includes(clean(c.nom)) || clean(c.nom).includes(target));
}
function updateTheoPanel(row=null,ti=-1){
  const temp=ti>=0?POSE_TABLE.temps[ti]:NaN;
  const param=ti>=0?POSE_TABLE.params[ti]:NaN;
  const tens=ti>=0?POSE_TABLE.tensions[ti]:NaN;
  const fth=row&&ti>=0?row.fleches[ti]:NaN;
  setText('theoLine', POSE_TABLE.line || val('ligne') || '—');
  setText('theoCable', POSE_TABLE.cable || selectedCable().nom || '—');
  setText('theoSpanBox', row?fmt(row.portee,2)+' m':'—');
  setText('theoTempBox', Number.isFinite(temp)?fmt(temp,1)+' °C':'—');
  setText('theoParamBox', Number.isFinite(param)?fmt(param,0)+' m':'—');
  setText('theoFlecheBox', Number.isFinite(fth)?fmt(fth,3)+' m':'—');
  setText('theoTensionBox', Number.isFinite(tens)?fmt(tens,0)+' daN':'—');
}
function applyPoseAuto(){
  if(!POSE_TABLE.rows.length){ updateTheoPanel(); return; }
  if(POSE_TABLE.line && !val('ligne')) document.getElementById('ligne').value=POSE_TABLE.line;
  if(POSE_TABLE.cable){
    const ci=findCableIndexByName(POSE_TABLE.cable);
    const sel=document.getElementById('cableSelect');
    if(ci>=0 && !sel.dataset.manualChanged){ sel.value=ci; updateCableInfo(); }
  }
  const g=val('pyloneG').trim(), d=val('pyloneD').trim();
  if(!g||!d){ updateTheoPanel(); return; }
  const row=POSE_TABLE.rows.find(r=>String(r.g)===g && String(r.d)===d) || POSE_TABLE.rows.find(r=>String(r.g)===d && String(r.d)===g);
  if(!row){ updateTheoPanel(); return; }
  const ti=nearestIndex(POSE_TABLE.temps,tempCorrigee());
  if(ti<0){ updateTheoPanel(row); return; }
  document.getElementById('spanTheo').value=String(row.portee).replace('.',',');
  document.getElementById('flecheTheo').value=String(row.fleches[ti]).replace('.',',');
  document.getElementById('theo').value=String(POSE_TABLE.params[ti]??'').replace('.',',');
  document.getElementById('poseStatus').value=`Auto : ${row.g}-${row.d} à ${POSE_TABLE.temps[ti]} °C`;
  document.getElementById('posePreview').innerHTML=`<strong>${POSE_TABLE.source||'Tableau importé'}</strong><br>Ligne : ${esc(POSE_TABLE.line||'—')} · câble : ${esc(POSE_TABLE.cable||'—')}<br>Distance théorique ${fmt(row.portee,2)} m · dénivelée ${fmt(row.deniv,2)} m · Fth ${fmt(row.fleches[ti],3)} m · paramètre ${fmt(POSE_TABLE.params[ti],0)} · tension théorique ${fmt(POSE_TABLE.tensions[ti],0)} daN · température retenue ${POSE_TABLE.temps[ti]} °C<br><small>La distance théorique est indicative : le calcul utilise uniquement la distance mesurée saisie.</small>`;
  updateTheoPanel(row,ti);
  refresh();
}
async function importPosePdf(file){
  const status=document.getElementById('poseStatus'); const preview=document.getElementById('posePreview');
  if(!file) return;
  if(!window.pdfjsLib){ status.value='PDF.js non chargé'; preview.textContent='Connexion internet nécessaire pour charger le lecteur PDF la première fois.'; return; }
  pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  status.value='Lecture du PDF...';
  const buf=await file.arrayBuffer(); const pdf=await pdfjsLib.getDocument({data:buf}).promise;
  let all='';
  for(let i=1;i<=pdf.numPages;i++){ const page=await pdf.getPage(i); const text=await page.getTextContent(); all+=' '+text.items.map(it=>it.str).join(' '); }
  all=all.replace(/,/g,'.').replace(/\s+/g,' ');
  const nums=s=> (s.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);
  const tempM=all.match(/Température\s*C°\s*([\s\S]*?)\s*Cote\s*C/i) || all.match(/Température\s*C°\s*([\s\S]*?)\s*Paramètre de pose/i);
  const paramM=all.match(/Paramètre de pose\s*m\s*([\s\S]*?)\s*Longueur/i);
  const tensM=all.match(/Tension horizontale\s*daN\s*([\s\S]*?)\s*Portée équivalente/i);
  const temps=tempM?nums(tempM[1]).slice(-25):[];
  const params=paramM?nums(paramM[1]).slice(-temps.length):[];
  const tensions=tensM?nums(tensM[1]).slice(-temps.length):[];
  const rows=[];
  const rowRe=/(\d+)\s+(\d+)\s+(\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s+F\d\s+((?:-?\d+(?:\.\d+)?\s+){10,40})/g;
  let m;
  while((m=rowRe.exec(all))){
    const vals=nums(m[5]).slice(0,temps.length);
    if(vals.length>=Math.min(10,temps.length)) rows.push({g:m[1],d:m[2],portee:Number(m[3]),deniv:Number(m[4]),fleches:vals});
  }
  const lineM=all.match(/Ligne\s*:\s*(.*?)\s*Indice/i);
  const cableM=all.match(/TYPE DE CÂBLE CONCERNE\s*(.*?)\s*PARAMETRE/i);
  const cableName=(cableM?cableM[1].trim():'').replace(/\s+/g,' ');
  const lineName=(lineM?lineM[1].trim():'').replace(/\s+Phase\s*\d+.*$/i,'').trim();
  POSE_TABLE={temps,params,tensions,rows,source:file.name,line:lineName,cable:cableName};
  if(POSE_TABLE.line) document.getElementById('ligne').value=POSE_TABLE.line;
  if(POSE_TABLE.cable){ const ci=findCableIndexByName(POSE_TABLE.cable); if(ci>=0){ const sel=document.getElementById('cableSelect'); sel.value=ci; delete sel.dataset.manualChanged; updateCableInfo(); } }
  status.value=`${rows.length} portées importées`;
  preview.innerHTML=`<strong>${file.name}</strong><br>Ligne détectée : ${esc(POSE_TABLE.line||'—')}<br>${rows.length} portées · ${temps.length} températures · câble détecté : ${esc(POSE_TABLE.cable||'—')}`;
  applyPoseAuto();
}

function calculate(){ applyPoseAuto(); const inp=getInputs(), res=papotoExact(inp.pts,inp.span), cable=selectedCable(), mass=selectedMass(), tol=tolForSpan(inp.span); document.getElementById('resultCard').hidden=false; if(!res.ok){setText('paramOut','—');setText('flecheOut','—');setText('ecartFlecheOut','—');setText('tensionOut','—'); const c=document.getElementById('conformity'); c.textContent='PAS DE SOLUTION'; c.className='pill bad'; setText('detailOut',res.error); return;} const tension=Number.isFinite(mass)?res.parametre*mass:NaN; const ecartF=Number.isFinite(inp.fth)&&inp.fth>0 ? (1-(res.flechemoy/inp.fth))*100 : NaN; const ok=Number.isFinite(ecartF)&&tol ? (ecartF<=tol.plus && ecartF>=tol.minus) : true; setText('paramOut',fmt(res.parametre,2)); setText('flecheOut',fmt(res.flechemoy,3)+' m'); setText('ecartFlecheOut',Number.isFinite(ecartF)?fmt(ecartF,2)+' %':'—'); setText('tensionOut',fmt(tension,0)+' daN'); const conf=document.getElementById('conformity'); conf.textContent=ok?'CONFORME':'HORS TOLÉRANCE'; conf.className='pill '+(ok?'good':'bad'); const variations=res.fleche.map(f=>((res.flechemoy-f)/res.flechemoy)*100); setText('detailOut',`Tolérance flèche appliquée : ${tol?tol.label:'—'} · Température corrigée = ${fmt(tempCorrigee(),1)} °C · masse ${fmt(mass,3)} kg/m · diamètre ${fmt(cable.diametre,2)} mm.`); document.getElementById('seriesOut').innerHTML=res.para.map((p,i)=>`<div><strong>Calcul ${i+1}</strong><br>Paramètre ${fmt(p,2)}<br>Flèche ${fmt(res.fleche[i],3)} m<br>Variation ${fmt(variations[i],2)} %</div>`).join(''); window.lastResult={...collectMeta(),distG:n(document.getElementById('distG')?.value),distD:n(document.getElementById('distD')?.value),spanCalc:window.lastDistanceCalc,span:inp.span,spanTheo:n(document.getElementById('spanTheo').value),fth:inp.fth,paramTheo:n(document.getElementById('theo').value),tensionTheo:(()=>{const ti=nearestIndex(POSE_TABLE.temps,tempCorrigee());return ti>=0?POSE_TABLE.tensions[ti]:NaN})(),param:res.parametre,fleche:res.flechemoy,ecartF,tension,ok,tol:tol?tol.label:'—',cable,mass,tempCorr:tempCorrigee(),pts:inp.pts,series:res}; buildPrintReport(); window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'}); }
function setText(id,v){document.getElementById(id).textContent=v;} function collectMeta(){return {date:document.getElementById('dateHeure').value,operateur:val('operateur'),ligne:val('ligne'),canton:val('canton'),pyloneG:val('pyloneG'),pyloneD:val('pyloneD'),armementG:val('armementG'),armementD:val('armementD'),positionCable:val('positionCable'),geoNom:val('geoNom'),geoPrenom:val('geoPrenom'),chefNom:val('chefNom'),chefPrenom:val('chefPrenom'),sigGeo:'',sigChef:'',armPreview:canvasData('armCanvas'),temperature:n(document.getElementById('temperature').value)};} function val(id){return document.getElementById(id).value||'';}
function drawCurve(res){ return; }
function drawArmement(){ const cv=document.getElementById('armCanvas'),ctx=cv.getContext('2d'),w=cv.width,h=cv.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#f8fafc';ctx.fillRect(0,0,w,h); const g=val('armementG'),d=val('armementD'); ctx.font='bold 13px Arial';ctx.fillStyle='#111827';ctx.fillText('Gauche : '+g,14,18);ctx.fillText('Droite : '+d,w/2+14,18); function mini(type,ox){ctx.strokeStyle='#111827';ctx.fillStyle='#111827';ctx.lineWidth=2;function line(a,b,c,d){ctx.beginPath();ctx.moveTo(ox+a,b);ctx.lineTo(ox+c,d);ctx.stroke()}function pt(x,y){ctx.beginPath();ctx.arc(ox+x,y,3,0,Math.PI*2);ctx.fill()}line(130,88,130,32); if(type.includes('triangle')){line(70,45,190,45);line(95,70,165,70);pt(78,45);pt(182,45);pt(105,70);pt(155,70);pt(130,30);} else if(type.includes('drapeau')){line(130,42,205,42);line(130,60,205,60);line(130,78,205,78);pt(205,42);pt(205,60);pt(205,78);pt(130,30);} else if(type.includes('chat')){line(65,48,195,48);line(90,75,170,75);pt(70,48);pt(190,48);pt(95,75);pt(165,75);pt(105,30);pt(155,30);} else if(type.includes('sapin')){line(65,38,195,38);line(85,60,175,60);line(105,82,155,82);pt(70,38);pt(190,38);pt(90,60);pt(170,60);pt(110,82);pt(150,82);pt(115,27);pt(145,27);} else if(type.includes('nappe')){line(55,62,205,62);for(let i=0;i<6;i++)pt(65+i*26,62);pt(90,34);pt(170,34);} else if(type.includes('danube')){line(65,62,195,62);pt(70,62);pt(112,62);pt(152,62);pt(190,62);pt(95,34);pt(165,34);} else {line(75,60,185,60);pt(80,60);pt(130,60);pt(180,60);} } mini(g,0); mini(d,w/2); ctx.strokeStyle='#cbd5e1';ctx.beginPath();ctx.moveTo(w/2,24);ctx.lineTo(w/2,h-8);ctx.stroke(); }
function updateCableInfo(){ const c=selectedCable(),m=selectedMass(); document.getElementById('cableInfo').innerHTML=`<strong>${c.nom}</strong> · ${c.famille} · ${c.type}<br>Diamètre : ${fmt(c.diametre,2)} mm · Masse utilisée : ${fmt(m,3)} kg/m · Correction T° : ${fmt(c.correctionT,0)} °C · T° corrigée actuelle : ${fmt(tempCorrigee(),1)} °C`; }
function buildPrintReport(){ if(!window.lastResult)return; const r=window.lastResult, date=r.date?new Date(r.date).toLocaleString('fr-FR'):new Date().toLocaleString('fr-FR'); document.getElementById('printReport').innerHTML=`
<div class="report-page compact">
  <div class="report-head redline"><div><h1>Contrôle réglage de câbles</h1><strong>PAPOTO HTB · EQOS</strong></div><img src="logo-eqos.png" class="report-logo" alt="EQOS Energie"></div>
  <div class="report-bar red">PAPOTO HTB · Fiche de contrôle</div>
  <div class="report-flex">
    <div class="report-main">
      <div class="report-grid clean compact-grid">
        <div><strong>Ligne</strong><br>${esc(r.ligne)}</div><div><strong>Canton</strong><br>${esc(r.canton)}</div>
        <div><strong>Pylônes</strong><br>${esc(r.pyloneG)} → ${esc(r.pyloneD)}</div><div><strong>Câble</strong><br>${esc(r.positionCable)} · ${esc(r.cable.nom)}</div>
        <div><strong>Armement G/D</strong><br>${esc(r.armementG)} / ${esc(r.armementD)}</div><div><strong>Date / opérateur</strong><br>${date} · ${esc(r.operateur)}</div>
        <div><strong>Distance théorique</strong><br>${fmt(r.spanTheo,2)} m</div><div><strong>Distance mesurée utilisée</strong><br>${fmt(r.span,2)} m${Number.isFinite(r.spanCalc)?`<br><small>calculée depuis P1/P5</small>`:''}</div>
      </div>
      <div class="report-theo"><div><small>Param. théorique</small><strong>${fmt(r.paramTheo,0)} m</strong></div><div><small>Flèche théorique</small><strong>${fmt(r.fth,3)} m</strong></div><div><small>Tension théorique</small><strong>${fmt(r.tensionTheo,0)} daN</strong></div><div><small>T° corrigée</small><strong>${fmt(r.tempCorr,1)} °C</strong></div></div>
      <table class="report-table result-table compact-table"><thead><tr><th>T° mes.</th><th>T° corr.</th><th>Fth</th><th>Fm</th><th>Écart</th><th>Tol.</th><th>Param.</th><th>Tension</th><th>Contrôle</th></tr></thead><tbody><tr><td>${fmt(r.temperature,1)} °C</td><td>${fmt(r.tempCorr,1)} °C</td><td>${fmt(r.fth,3)}</td><td>${fmt(r.fleche,3)}</td><td>${fmt(r.ecartF,2)} %</td><td>${esc(r.tol)}</td><td>${fmt(r.param,2)}</td><td>${fmt(r.tension,0)} daN</td><td class="report-ok ${r.ok?'goodtxt':'badtxt'}">${r.ok?'CONFORME':'HORS TOL.'}</td></tr></tbody></table>
      <table class="report-table compact-table"><thead><tr><th>Point</th><th>Désignation</th><th>H gon</th><th>V gon</th></tr></thead><tbody>${r.pts.map((p,i)=>`<tr><td>${i+1}</td><td>${esc(pointNames[i][0])}</td><td>${fmt(p.h,4)}</td><td>${fmt(p.v,4)}</td></tr>`).join('')}</tbody></table>
    </div>
    <div class="report-side"><strong>Armements</strong>${r.armPreview?`<br><img class="report-arm-img small-arm" src="${r.armPreview}">`:''}</div>
  </div>
  <div class="report-sign-grid compact-sign"><div class="report-sign"><strong>Géomètre</strong><br>${esc(r.geoPrenom)} ${esc(r.geoNom)}<div class="sign-box">Signature</div></div><div class="report-sign"><strong>Chef de chantier</strong><br>${esc(r.chefPrenom)} ${esc(r.chefNom)}<div class="sign-box">Signature</div></div></div>
  <div class="report-foot"><span>Editeur : ${esc(r.operateur)}</span><span>Les copies électroniques et impressions échappent au contrôle documentaire</span><span>PAPOTO V10</span></div>
</div>`; }
function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));}
function saveLocal(){ if(!window.lastResult)return; const arr=JSON.parse(localStorage.getItem('papotoHistoryV10')||'[]'); arr.unshift(window.lastResult); localStorage.setItem('papotoHistoryV10',JSON.stringify(arr.slice(0,60))); renderHistory(); nextCable(); }
function nextCable(){ const sel=document.getElementById('positionCable'); if(sel.selectedIndex < sel.options.length-1){ sel.selectedIndex += 1; } for(let i=0;i<5;i++){ document.getElementById(`h${i}`).value=''; document.getElementById(`v${i}`).value=''; } document.getElementById('resultCard').hidden=true; window.lastResult=null; refresh(); document.getElementById('h0').focus(); }
function loadHistory(i){ const arr=JSON.parse(localStorage.getItem('papotoHistoryV10')||'[]'); const r=arr[i]; if(!r)return; ['operateur','ligne','canton','pyloneG','pyloneD','geoNom','geoPrenom','chefNom','chefPrenom'].forEach(id=>{document.getElementById(id).value=r[id]||''}); document.getElementById('armementG').value=r.armementG||armements[0]; document.getElementById('armementD').value=r.armementD||armements[0]; document.getElementById('positionCable').value=r.positionCable||'G1'; document.getElementById('temperature').value=Number.isFinite(r.temperature)?String(r.temperature).replace('.',','):''; document.getElementById('dateHeure').value=r.date||''; document.getElementById('span').value=Number.isFinite(r.span)?String(r.span).replace('.',','):''; if(document.getElementById('distG')) document.getElementById('distG').value=Number.isFinite(r.distG)?String(r.distG).replace('.',','):''; if(document.getElementById('distD')) document.getElementById('distD').value=Number.isFinite(r.distD)?String(r.distD).replace('.',','):''; window.lastDistanceCalc=Number.isFinite(r.spanCalc)?r.spanCalc:NaN; if(document.getElementById('spanTheo')) document.getElementById('spanTheo').value=Number.isFinite(r.spanTheo)?String(r.spanTheo).replace('.',','):''; document.getElementById('flecheTheo').value=Number.isFinite(r.fth)?String(r.fth).replace('.',','):''; if(r.cable){ const idx=CABLES.findIndex(c=>c.nom===r.cable.nom); if(idx>=0)document.getElementById('cableSelect').value=idx; } (r.pts||[]).forEach((p,i)=>{ if(i<5){ document.getElementById(`h${i}`).value=Number.isFinite(p.h)?String(p.h).replace('.',','):''; document.getElementById(`v${i}`).value=Number.isFinite(p.v)?String(p.v).replace('.',','):''; }}); updateCableInfo(); drawArmement(); refresh(); document.getElementById('resultCard').hidden=false; window.lastResult=r; setText('paramOut',fmt(r.param,2)); setText('flecheOut',fmt(r.fleche,3)+' m'); setText('ecartFlecheOut',Number.isFinite(r.ecartF)?fmt(r.ecartF,2)+' %':'—'); setText('tensionOut',fmt(r.tension,0)+' daN'); const conf=document.getElementById('conformity'); conf.textContent=r.ok?'CONFORME':'HORS TOLÉRANCE'; conf.className='pill '+(r.ok?'good':'bad'); setText('detailOut',`Calcul repris depuis l’historique. Température corrigée = ${fmt(r.tempCorr,1)} °C.`); document.getElementById('seriesOut').innerHTML=''; buildPrintReport(); window.scrollTo({top:0,behavior:'smooth'}); }
function renderHistory(){ const arr=JSON.parse(localStorage.getItem('papotoHistoryV10')||'[]'); document.getElementById('historyList').innerHTML=arr.length?arr.map((r,i)=>`<button class="hist" onclick="loadHistory(${i})"><strong>${r.date||''} · ${r.positionCable||''} · ${r.cable?.nom||''}</strong><br>${r.ligne||''} · ${r.pyloneG||''}-${r.pyloneD||''} · Fm ${fmt(r.fleche,3)} m · Dist. mes. ${fmt(r.span,2)} m · écart ${fmt(r.ecartF,2)} % · ${r.ok?'conforme':'hors tolérance'}<br><small>Cliquer pour rouvrir / modifier</small></button>`).join(''):'<p class="mini">Aucun calcul sauvegardé sur cette tablette.</p>'; }
function init(){ ['armementG','armementD'].forEach(id=>document.getElementById(id).innerHTML=armements.map(a=>`<option>${a}</option>`).join('')); document.getElementById('cableSelect').innerHTML=CABLES.map((c,i)=>`<option value="${i}">${c.nom}</option>`).join(''); const d=new Date(); d.setMinutes(d.getMinutes()-d.getTimezoneOffset()); document.getElementById('dateHeure').value=d.toISOString().slice(0,16); buildRows(); ['span','spanTheo','theo','flecheTheo'].forEach(id=>document.getElementById(id)?.addEventListener('input',refresh)); ['distG','distD'].forEach(id=>document.getElementById(id)?.addEventListener('input',()=>{window.lastDistanceCalc=NaN; document.getElementById('useDistanceBtn').disabled=true;})); document.getElementById('calcDistanceBtn')?.addEventListener('click',calcAccrochageDistance); document.getElementById('useDistanceBtn')?.addEventListener('click',useCalculatedDistance); ['pyloneG','pyloneD','temperature'].forEach(id=>document.getElementById(id).addEventListener('change',applyPoseAuto)); document.getElementById('posePdf')?.addEventListener('change',e=>importPosePdf(e.target.files[0]).catch(err=>{document.getElementById('poseStatus').value='Erreur import PDF'; document.getElementById('posePreview').textContent=err.message;})); ['cableSelect','massMode','temperature'].forEach(id=>document.getElementById(id).addEventListener('input',()=>{ if(id==='cableSelect') document.getElementById('cableSelect').dataset.manualChanged='1'; updateCableInfo();applyPoseAuto();refresh();})); ['armementG','armementD'].forEach(id=>document.getElementById(id).addEventListener('change',drawArmement)); dots.forEach((d,i)=>d.addEventListener('click',()=>document.getElementById(`h${i}`).focus())); calcBtn.addEventListener('click',calculate); document.getElementById('saveBtn').addEventListener('click',saveLocal); document.getElementById('clearBtn').addEventListener('click',()=>{localStorage.removeItem('papotoHistoryV10');renderHistory();}); document.getElementById('copyBtn').addEventListener('click',()=>{if(window.lastResult)navigator.clipboard.writeText(`PAPOTO V10
${window.lastResult.ligne}
${window.lastResult.pyloneG}-${window.lastResult.pyloneD}
Cable ${window.lastResult.cable.nom} ${window.lastResult.positionCable}
Fm ${fmt(window.lastResult.fleche,3)} m
Ecart ${fmt(window.lastResult.ecartF,2)} %
Tension ${fmt(window.lastResult.tension,0)} daN
${window.lastResult.ok?'CONFORME':'HORS TOLERANCE'}`);}); document.getElementById('printBtn').addEventListener('click',()=>{buildPrintReport();window.print();}); window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;const b=document.getElementById('installBtn');b.hidden=false;b.onclick=()=>deferredPrompt.prompt();}); if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js'); drawArmement(); updateCableInfo(); updateTheoPanel(); renderHistory(); refresh(); }
init();
