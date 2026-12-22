'use strict';
/* ===== Interfaz ===== */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=(v,d)=>(typeof v==='number'?v.toFixed(d===undefined?1:d):v);
const badge=(t)=>'<span class="bd '+t+'">'+(t==='real'?'REAL':t==='sim'?'SIM':'ESQ')+'</span>';
let sparkTag=null;

/* ----- Capas ----- */
function buildLayers(){
  const box=$('layers');box.innerHTML='';
  Object.keys(CATS).forEach(k=>{
    const n=ALL_ASSETS.filter(a=>a.cat===k).length;if(!n)return;
    const l=document.createElement('label');l.className='chk';
    l.innerHTML='<input type="checkbox" '+(LAYER[k]?'checked':'')+'><i style="background:'+CATS[k].c+'"></i>'+CATS[k].n+' <small>'+n+'</small>';
    l.querySelector('input').onchange=e=>{LAYER[k]=e.target.checked;applyVisibility()};box.appendChild(l);
  });
}
function buildAssetList(filter){
  const box=$('alist');box.innerHTML='';filter=(filter||'').toLowerCase();
  Object.keys(CATS).forEach(k=>{
    const items=ALL_ASSETS.filter(a=>a.cat===k&&a.name.toLowerCase().includes(filter));if(!items.length)return;
    const h=document.createElement('div');h.className='ah';h.textContent=CATS[k].n;box.appendChild(h);
    items.forEach(a=>{const d=document.createElement('div');d.className='ai';d.innerHTML='<i style="background:'+ST[a.st][1]+'"></i>'+esc(a.name);d.onclick=()=>selectAsset(a,true);box.appendChild(d)});
  });
}

/* ----- Panel derecho ----- */
function sensorValue(s,a,T,sunAlt){
  if(s.live==='dome')return {v:(a?a.open:0)*100,sim:true};
  if(s.live==='ha')return {v:(a&&a.obj.userData.ha?((a.obj.userData.ha.rotation.y*180/Math.PI+540)%180)-90:0),sim:true};
  if(s.site){const r=siteVal(s.site,T,sunAlt);return {v:r.v,sim:!r.real,real:r.real}}
  const r=REAL[s.tag];if(r!==undefined)return {v:r,real:true};
  const rng=(s.max-s.min)*0.06;return {v:genSensor(s.tag,s.nominal,rng,T),sim:true};
}
function spark(canvas,fn,min,max){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);
  const N=72;const vals=[];let lo=Infinity,hi=-Infinity;
  for(let i=0;i<N;i++){const v=fn(i/(N-1));vals.push(v);lo=Math.min(lo,v);hi=Math.max(hi,v)}
  if(min!==undefined)lo=Math.min(lo,min);if(max!==undefined)hi=Math.max(hi,max);if(hi-lo<1e-9){hi+=1;lo-=1}
  c.strokeStyle='#58a6ff';c.lineWidth=1.6;c.beginPath();
  vals.forEach((v,i)=>{const x=i/(N-1)*w,y=h-4-(v-lo)/(hi-lo)*(h-8);i?c.lineTo(x,y):c.moveTo(x,y)});c.stroke();
  c.fillStyle='#8b949e';c.font='10px sans-serif';c.fillText(hi.toFixed(2),2,10);c.fillText(lo.toFixed(2),2,h-2);
}
const WO=['Lubricación de rodamientos de azimut','Calibración de sensores de viento y humedad','Inspección de sellos de la rendija','Limpieza de óptica y revisión de actuadores','Revisión de drives y encoders','Prueba de respaldo de energía','Verificación de alineación y colimación','Inspección estructural de la montura'];
function maintBlock(a){
  const h=health(a),seed=hstr(a.id);
  const next=new Date(CLK.base.getTime()+(CLK.day+8+seed%70)*864e5).toLocaleDateString('es-CL',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'});
  const hrs=3000+(seed*37)%9000+Math.floor(CLK.day*8);
  const col=h>80?'#4caf7d':h>60?'#d9a66f':'#d9534f';
  let wo='';for(let i=0;i<3;i++){const t=WO[(seed+i*3)%WO.length];const st=['Programada','En curso','Pendiente'][(seed+i)%3];wo+='<tr><td>OT-'+(1000+(seed*7+i*13)%900)+'</td><td>'+esc(t)+'</td><td>'+st+'</td></tr>'}
  return '<h4>Mantenimiento '+badge('sim')+'</h4>'+
   '<div class="kv"><span>Índice de salud</span><b style="color:'+col+'">'+h.toFixed(0)+' %</b></div><div class="bar"><u style="width:'+h+'%;background:'+col+'"></u></div>'+
   '<div class="kv"><span>Horas de operación acumuladas</span><b>'+hrs.toLocaleString('es-CL')+' h</b></div>'+
   '<div class="kv"><span>Próximo servicio</span><b>'+next+'</b></div>'+
   '<table class="wo"><tr><th>OT</th><th>Tarea</th><th>Estado</th></tr>'+wo+'</table>';
}
function siteBlock(tags){
  const T=clockT(),sun=sunState();let h='<h4>Condiciones del sitio '+badge('sim')+'</h4><div class="grid2">';
  tags.forEach(tag=>{const t=SITE_TAGS[tag],r=siteVal(tag,T,sun.alt);h+='<div class="m" data-sp="'+tag+'"><small>'+t.n+'</small><b>'+fmt(r.v,t.d)+' <em>'+t.u+'</em></b>'+(r.real?badge('real'):'')+'</div>'});
  return h+'</div>';
}
function renderPanel(){
  const P=$('panel');document.body.classList.toggle('msel',!!selA);
  if(!selA){P.innerHTML='<div class="empty"><h3>Selecciona un activo</h3><p>Haz clic en un telescopio, edificio o en la lista de la izquierda. Los datos marcados <span class="bd real">REAL</span> provienen de fuentes públicas; los marcados <span class="bd sim">SIM</span> son simulados; <span class="bd esq">ESQ</span> indica disposición esquemática.</p></div>';return}
  const a=selA,T=clockT(),sun=sunState();const st=ST[a.st];
  let h='<div class="ph"><span class="tag" style="background:'+CATS[a.cat].c+'">'+CATS[a.cat].n+'</span><h3>'+esc(a.name)+'</h3>';
  h+='<div class="stl"><i style="background:'+st[1]+'"></i>'+st[0]+(a.scope?' · <b>'+esc(a.status||'-')+'</b> '+badge('sim'):'')+'</div></div>';
  h+='<h4>Datos de fuentes públicas '+badge('real')+'</h4><ul class="facts">';
  a.real.forEach(f=>{h+='<li>'+esc(f[0])+' <a href="'+SRC[f[1]][1]+'" target="_blank" rel="noopener" title="'+esc(SRC[f[1]][0])+'">['+esc(f[1])+']</a></li>'});
  h+='</ul>';
  if(a.note)h+='<p class="warnt">'+esc(a.note)+'</p>';
  h+='<p class="note">Año de inicio considerado: '+a.start+(a.yv?'':' (aproximado)')+' · Posición '+badge('esq')+'</p>';
  if(a.sensors)h+=siteBlock(a.sensors);
  else if(a.cat==='energy'){h+=siteBlock(['PV-POWER','SITE-LOAD']);const pv=siteVal('PV-POWER',T,sun.alt).v,ld=siteVal('SITE-LOAD',T,sun.alt).v;h+='<div class="kv"><span>Cobertura solar instantánea</span><b id="cov">'+clamp(pv/ld*100,0,100).toFixed(0)+' %</b></div><canvas id="spk" width="290" height="60"></canvas>'}
  else if(a.scope)h+=siteBlock(a.radio?['SITE-WIND','SITE-PWV','SITE-TEMP']:a.st==='bld'?['SITE-WIND','SITE-PROG']:['SITE-WIND','SITE-RH','SITE-SEEING']);
  // despiece
  const parts=a.obj.userData.parts||[];
  if(parts.length){
    h+='<h4>Despiece y partes</h4><div class="row"><label>Despiece</label><input id="exp" type="range" min="0" max="100" value="'+(explode.asset===a?Math.round(explode.target*100):0)+'"></div>'+
       '<div class="row"><label class="chk" style="width:auto"><input id="xr" type="checkbox" '+(xray?'checked':'')+'>Ver interior (rayos X)</label></div><div class="plist">';
    parts.forEach(p=>{h+='<div class="pi'+(selP===p?' on':'')+'" data-pid="'+p.id+'"><i style="background:'+(SYSCOL[p.sys]||'#888')+'"></i><span>'+esc(p.name)+'</span><small>'+p.id+'</small></div>'});
    h+='</div>';
  }
  if(selP){
    const p=selP;h+='<div class="pcard"><h4>'+esc(p.name)+'</h4><div class="kv"><span>ID</span><b>'+p.id+'</b></div><div class="kv"><span>Sistema</span><b>'+p.sys+'</b></div>';
    if(p.props.notes)h+='<p>'+esc(p.props.notes)+(p.props.source?' <a href="'+SRC[p.props.source][1]+'" target="_blank" rel="noopener">['+p.props.source+']</a> '+badge('real'):(p.props.estimated?' '+badge('esq'):''))+'</p>';
    else if(p.props.estimated)h+='<p class="note">Geometría y datos estimados '+badge('esq')+'</p>';
    if(p.sensors.length){h+='<h4>Sensores '+badge('sim')+'</h4>';
      p.sensors.forEach(s=>{const r=sensorValue(s,a,T,sun.alt);const pct=clamp((r.v-s.min)/(s.max-s.min)*100,0,100);
        h+='<div class="sen" data-tag="'+s.tag+'"><div class="kv"><span>'+esc(s.name)+'<br><small>'+s.tag+'</small></span><b>'+fmt(r.v,s.dec!==undefined?s.dec:1)+' <em>'+s.unit+'</em> '+(r.real?badge('real'):'')+'</b></div><div class="bar"><u style="width:'+pct+'%"></u></div></div>'});
      h+='<canvas id="spk" width="290" height="60"></canvas>'}
    h+='</div>';
  }
  if(a.cat!=='monitor'&&a.cat!=='historic')h+=maintBlock(a);
  P.innerHTML=h;
  const ex=$('exp');if(ex){ex.oninput=e=>{const nv=e.target.value/100;if(explode.target===0&&nv>0)flyToAsset(a);explode.asset=a;explode.target=nv}}
  const xr=$('xr');if(xr)xr.onchange=e=>{xray=e.target.checked;xrayAll(xray);if(explode.asset)setEnclosureOpacity(explode.asset,xray?0.12:1)};
  P.querySelectorAll('.pi').forEach(el=>el.onclick=()=>{const p=parts.find(q=>q.id===el.dataset.pid);if(!explode.asset||explode.asset!==a){explode.asset=a}selectPart(p)});
  P.querySelectorAll('.sen').forEach(el=>el.onclick=()=>{sparkTag=el.dataset.tag;drawSpark()});
  P.querySelectorAll('[data-sp]').forEach(el=>el.onclick=()=>{sparkTag=el.dataset.sp;drawSpark()});
  if(!sparkTag||a.cat==='energy')sparkTag=a.cat==='energy'?'PV-POWER':(selP&&selP.sensors[0]?selP.sensors[0].tag:(a.sensors?a.sensors[0]:'SITE-WIND'));
  drawSpark();
}
function drawSpark(){
  const c=$('spk');if(!c||!sparkTag)return;const T0=clockT(),sun=sunState();
  if(SITE_TAGS[sparkTag]){const t=SITE_TAGS[sparkTag];spark(c,f=>{const T=T0-12+f*12;const sa=sunStateAt(T).alt;return t.f(T,sa)})}
  else{let s=null;ALL_ASSETS.forEach(a=>(a.obj.userData.parts||[]).forEach(p=>p.sensors.forEach(q=>{if(q.tag===sparkTag)s=q})));
    if(s)spark(c,f=>{const T=T0-12+f*12;if(s.site)return SITE_TAGS[s.site].f(T);return genSensor(s.tag,s.nominal,(s.max-s.min)*0.06,T)},s.min,s.max)}
}
function sunStateAt(T){const sv=[CLK.day,CLK.hour];CLK.day=Math.floor(T/24);CLK.hour=T-CLK.day*24;const s=sunState();CLK.day=sv[0];CLK.hour=sv[1];return s}
function renderAlerts(){const b=$('alerts');b.innerHTML=ALERTS.length?ALERTS.map(a=>'<div class="al '+a.lvl+'"><small>'+a.t+'</small>'+esc(a.txt)+'</div>').join(''):'<div class="al ok">Sin alertas activas</div>'}

/* ----- Barra de tiempo ----- */
function wireTime(){
  const ts=$('tslider');ts.oninput=e=>{CLK.hour=e.target.value/100*24;CLK.play=false;$('play').textContent='▶'};
  $('play').onclick=()=>{CLK.play=!CLK.play;$('play').textContent=CLK.play?'⏸':'▶'};
  $('speed').onchange=e=>{CLK.speed=+e.target.value};
  $('btnNight').onclick=()=>{CLK.hour=23.5;CLK.play=false;$('play').textContent='▶'};
  $('btnNow')&&($('btnNow').onclick=()=>{syncNow();CLK.speed=1;$('speed').value='1';CLK.play=true;$('play').textContent='⏸'});
  $('btnDay').onclick=()=>{CLK.hour=13;CLK.play=false;$('play').textContent='▶'};
  $('btnDusk').onclick=()=>{CLK.hour=19.2;CLK.play=false;$('play').textContent='▶'};
  $('year').oninput=e=>{YEAR=+e.target.value;yearMode=YEAR<2026;$('yl').textContent=yearMode?YEAR:'Hoy';applyVisibility();renderTimeline()};
  window.TL=LS_EV;renderTimeline();
}
function renderTimeline(){
  const y=yearMode?YEAR:2026;{const L=TL.filter(e=>e[0]<=y).reverse();$('tl').innerHTML=L.length?L.map((e,i)=>'<div class="tle'+(i===0?' cur':'')+'"><b>'+e[0]+'</b> '+esc(e[1])+' <a href="'+SRC[e[2]][1]+'" target="_blank" rel="noopener">[fuente]</a></div>').join(''):'<div class="tle">Sin hitos registrados hasta '+y+'</div>';$('tl').scrollTop=0;$('tlc').textContent=L.length+' hito'+(L.length===1?'':'s')+' hasta '+y+(L.length>4?' · desliza para ver más':'')}
}

const LS_EV=[[1964,'ESO y Chile firman el contrato; se adquieren 627 km²','about'],[1966,'Se completa el camino de acceso','about'],[1969,'Inauguración oficial (25 de marzo)','about'],[1977,'Inicia operaciones el telescopio de 3,6 m','t36ov'],[1979,'Telescopio danés de 1,54 m en uso','national'],[1984,'Inicia el 2,2 m MPG/ESO','national22'],[1987,'Se instala el SEST de 15 m','wiki'],[1989,'Primera luz del NTT','ntt'],[1998,'Primera luz del telescopio Euler','euler'],[2002,'REM inicia operaciones; cierra el telescopio de 1,5 m','national'],[2003,'HARPS entra en operación regular','harps10'],[2006,'TAROT comienza a trabajar en La Silla','potw'],[2010,'Primera luz de TRAPPIST-Sur','trappist'],[2013,'El 2,2 m pasa a ser operado por la MPG','national'],[2016,'Entra en servicio la planta solar de 1,7 MW','solar'],[2019,'BlackGEM se instala en La Silla','blackgem'],[2023,'BlackGEM inicia su ciencia (1-abr)','blackgem'],[2025,'SOXS realiza sus primeras observaciones en el NTT','soxs']];

/* ----- Escenarios ----- */
function setScenario(k){
  SCEN.wind=0;SCEN.hum=0;SCEN.cloud=0;SCEN.name=k;lastAlertKey={};
  if(k==='wind'){SCEN.wind=15}if(k==='hum'){SCEN.hum=55}if(k==='cloud'){SCEN.cloud=0.85}
  document.querySelectorAll('#scen button').forEach(b=>b.classList.toggle('on',b.dataset.s===k));
  if(k!=='normal'){CLK.hour=23.5;CLK.play=false;$('play').textContent='▶'}
}

/* ----- Recorrido guiado ----- */
const LS_TOUR=[
 {t:'Vista general del complejo',x:-1100,y:900,z:500,tx:60,ty:0,tz:-20,d:4,id:null,cap:'La Silla: a unos 2.400 m, en la Región de Coquimbo. Disposición según el plano general de ESO, a escala del plano.'},
 {t:'Telescopio ESO 3,6 m',id:'T36',cap:'Opera HARPS y NIRPS. Se cierra con viento sobre 18 m/s: prueba el escenario de ráfaga de viento.'},
 {t:'NTT',id:'NTT',cap:'Pionero de la óptica activa. SOXS, su nuevo espectrógrafo para eventos transitorios, comenzó a observar en dic-2025.'},
 {t:'Telescopio MPG/ESO 2,2 m',id:'MPG22',cap:'En La Silla desde 1984; operado por la Max-Planck-Gesellschaft desde 2013.'},
 {t:'Telescopios alojados',id:'EULER',cap:'Euler (Ginebra), danés de 1,54 m, REM, TAROT, TRAPPIST, ExTrA y BlackGEM comparten la infraestructura del sitio.'},
 {t:'BlackGEM y ExTrA',id:'BLACKGEM',cap:'Tres telescopios de 0,65 m buscan contrapartes de ondas gravitacionales; ExTrA cazan planetas alrededor de enanas rojas.'},
 {t:'Planta solar',id:'SOLAR',cap:'1,7 MW; cubre más de la mitad del consumo anual del observatorio.'},
 {t:'SEST: patrimonio',id:'SEST',cap:'El antiguo radiotelescopio submilimétrico sueco-ESO de 15 m, hoy dado de baja.'},
 {t:'Alojamiento y soporte',id:'HOTEL',cap:'Hotel, dormitorios D1-D8, talleres, criogenia y planta de calefacción sostienen la operación.'}
];
let TOUR=LS_TOUR;let tourI=-1,tourTimer=null;
function tourStep(i){
  if(i>=TOUR.length){tourStop();return}
  tourI=i;const s=TOUR[i];$('tourcap').style.display='block';$('tourcap').innerHTML='<b>'+(i+1)+'/'+TOUR.length+' · '+esc(s.t)+'</b><br>'+esc(s.cap);
  if(s.id){const a=A(s.id);selectAsset(a,true);if(!LAYER[a.cat]){LAYER[a.cat]=true;applyVisibility();buildLayers()}}
  else{selA=null;updateBox();renderPanel();flyTo(new THREE.Vector3(s.x,s.y+(CUR.dy||0),s.z),new THREE.Vector3(s.tx,s.ty+(CUR.dy||0),s.tz),s.d)}
  tourTimer=setTimeout(()=>tourStep(i+1),7500);
}
function tourStop(){clearTimeout(tourTimer);tourI=-1;$('tourcap').style.display='none';$('btnTour').textContent='▶ Recorrido guiado'}
$('btnTour').onclick=()=>{if(tourI>=0){tourStop();return}$('btnTour').textContent='■ Detener recorrido';CLK.hour=16.8;CLK.play=true;$('play').textContent='⏸';tourStep(0)};

/* ----- Datos reales importados ----- */
function importReal(text,name){
  try{
    let obj;try{obj=JSON.parse(text)}catch(e){obj={};text.split(/\r?\n/).forEach(l=>{const m=l.split(/[;,\t]/);if(m.length>=2&&isFinite(+m[1]))obj[m[0].trim()]=+m[1]})}
    const src=obj.overrides||obj.tags||obj;let n=0;
    Object.keys(src).forEach(k=>{const v=+src[k];if(isFinite(v)){REAL[k]=v;n++}});
    $('impmsg').textContent=n+' valor(es) reales cargados desde '+name+'. Ahora aparecen con la insignia REAL.';
    renderPanel();
  }catch(e){$('impmsg').textContent='No se pudo leer el archivo: '+e.message}
}
$('btnTpl').onclick=()=>{
  const tpl={descripcion:'Reemplaza los valores simulados por mediciones reales. Claves = tags del gemelo.',overrides:{'SITE-WIND':8.4,'SITE-TEMP':12.1,'SITE-RH':35,'SITE-SEEING':0.92,'SITE-SQM':21.6,'PV-POWER':0,'SITE-LOAD':870,'T36-HARPS-TT-001':15.002}};
  const txt=JSON.stringify(tpl,null,2);$('tplbox').style.display='block';$('tplbox').value=txt;$('tplbox').select();
  try{navigator.clipboard.writeText(txt).then(()=>{$('impmsg').textContent='Plantilla copiada. Pégala en un archivo .json, ajusta los valores y cárgalo aquí.'},()=>{$('impmsg').textContent='Copia la plantilla del cuadro de texto y guárdala como .json.'})}catch(e){$('impmsg').textContent='Copia la plantilla del cuadro de texto y guárdala como .json.'}};
$('btnApply').onclick=()=>{importReal($('tplbox').value,'el cuadro de texto')};
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>importReal(r.result,f.name);r.readAsText(f)};
$('btnClearReal').onclick=()=>{Object.keys(REAL).forEach(k=>delete REAL[k]);$('impmsg').textContent='Se volvió a datos simulados.';renderPanel()};


/* ----- Logística y repuestos: distinta para cada sitio ----- */
function openLog(){
  const L=k=>SRC[k]?' <a target="_blank" rel="noopener" href="'+SRC[k][1]+'">[fuente]</a>':'';
  const li=(t,k)=>'<li>'+t+(k?L(k):'')+'.</li>';
  const sec=(t,b,items)=>'<h4>'+t+' <span class="b '+b+'">'+b.toUpperCase()+'</span></h4><ul>'+items.join('')+'</ul>';
  const flow=(r1,r2,note)=>{const W=900,n1=r1.length,g=14,w1=(W-16-g*(n1-1))/n1;let o='<svg viewBox="0 0 900 '+(r2.length?232:132)+'" style="width:100%;max-width:900px"><defs><marker id="ah" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8z" fill="#58a6ff"/></marker></defs>';
    const box=(x,y,w,t,c)=>'<g><rect x="'+x+'" y="'+y+'" width="'+w+'" height="50" rx="8" fill="'+c+'" stroke="#3b5272"/>'+t.split('|').map((s,i,A)=>'<text x="'+(x+w/2)+'" y="'+(y+27-(A.length-1)*7+i*14)+'" text-anchor="middle" fill="#e6edf5" font-size="11">'+s+'</text>').join('')+'</g>';
    const ar=(x1,y1,x2,y2)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#58a6ff" stroke-width="1.6" marker-end="url(#ah)"/>';
    r1.forEach((s,i)=>{const x=8+i*(w1+g);o+=box(x,16,w1,s[0],s[1]||'#162337');if(i<n1-1)o+=ar(x+w1,41,x+w1+g,41)});
    if(r2.length){const n2=r2.length,w2=(W-16-g*(n2-1))/n2;const lx=8+(n1-1)*(w1+g)+w1/2;o+=ar(lx,66,8+(n2-1)*(w2+g)+w2/2,106);
      r2.forEach((s,i)=>{const j=n2-1-i;const x=8+j*(w2+g);o+=box(x,106,w2,s[0],s[1]||'#1f3a2a');if(i<n2-1)o+=ar(x,131,x-g,131)})}
    return o+'<text x="8" y="'+(r2.length?218:118)+'" fill="#8b98a9" font-size="11">'+(note||'Esquema del flujo (ESQ): los pasos salen de fuentes públicas; tiempos y stocks reales no son públicos.')+'</text></svg>'};
  const tab=rows=>'<table style="width:100%;border-collapse:collapse;font-size:12px"><tr style="color:#8b98a9;text-align:left"><th>Componente (ejemplo)</th><th>Quién lo atiende</th><th>Origen típico</th><th>Mecanismo</th></tr>'+rows.map(r=>'<tr style="border-top:1px solid #223044">'+r.map(c=>'<td style="padding:5px 6px 5px 0">'+c+'</td>').join('')+'</tr>').join('')+'</table>';
  const ESO_COMMON=sec('Compras, aduana y envíos de ESO en Chile','real',[
    li('Compras y logística de ESO en Chile están en Vitacura (Santiago); el grupo de logística gestiona importaciones y exportaciones, transitarios, puertos, aeropuertos y documentos de aduana','log_import'),
    li('ESO licita servicios de agente de aduanas para ESO y ALMA en Chile, además de seguros de transporte','log_cft'),
    li('Los departamentos de logística e instalaciones de Garching y Vitacura se fusionaron; con el ELT hay envíos casi regulares Europa-Chile y bodegas en ambos sitios','log_fl25')]);
  const NOTPUB='<h4>Lo que no es público</h4><p style="color:#9aa7b8;font-size:12px">Inventarios, números de parte, stocks mínimos, plazos de entrega y consumos. Para el gemelo se pueden modelar con datos simulados o importar desde el sistema de mantención si se tiene acceso.</p>';
  const ex='<p style="color:#9aa7b8;font-size:12px">Ejemplos ilustrativos de tipo de componente y vía, no el inventario real.</p>';
  const id=CUR&&CUR.id;let title,intro,svg,body;
  if(id==='lasilla'){
    title='La Silla';intro='Cómo llegan las partes y el personal a La Silla, a unos 160 km al norte de La Serena.';
    svg=flow([['Proveedores'],['Puerto o|aeropuerto'],['Agente de|aduanas'],['Logística|Vitacura'],['Oficina ESO|La Serena'],['La Silla','#1f3a2a']],[['Bodega y taller'],['Grupo TMES'],['Telescopio'],['Retorno a|proveedor','#2a2540']]);
    body=sec('Acceso y apoyo desde La Serena','real',[
      li('La Silla está a unos 600 km al norte de Santiago y unos 160 km al norte de La Serena, a 2.400 m; el aeropuerto más cercano es La Florida, en La Serena','log_ls_travel'),
      li('La Oficina de ESO en La Serena apoya la operación de La Silla y es el nexo con los demás sitios de ESO en Chile','log_ls_travel'),
      li('Esa oficina es el punto de contacto para el correo postal del observatorio y el transporte desde y hacia el sitio','log_ls_serena'),
      li('Desde el periodo 84 (octubre de 2009) el transporte terrestre entre el observatorio y el aeropuerto de La Serena funciona de lunes a viernes','log_ls_ops')])
     +sec('Mantención en el sitio','real',[
      li('La Silla Science Operations incluye un grupo de Mantención Técnica y Apoyo de Ingeniería (TMES) además de las operaciones de día y noche','log_ls_staff'),
      li('Desde 1965 hubo en el sitio taller y bodega, primero en instalaciones provisorias','lshist')])
     +ESO_COMMON+'<h4>Ejemplo de repuestos críticos <span class="b esq">ESQ</span></h4>'+tab([['Detector o criostato (HARPS, NIRPS)','Instrumentación + consorcio','Europa','Envío internacional'],['Motor o rodamiento de montura (3,6 m, NTT)','Mecánica (TMES)','Mixto','Stock en bodega'],['Recubrimiento de espejo','Óptica','Local','Plan de mantención'],['Telescopios alojados (Euler, TRAPPIST…)','Equipo de cada institución','Institución dueña','Envío propio']])+ex+NOTPUB;
  }else if(id==='armazones'){
    title='ELT (Cerro Armazones)';intro='Cómo llegan desde Europa las piezas del ELT. El montaje se apoya en Paranal, a unos 20 km.';
    svg=flow([['Fábricas|en Europa'],['Puerto|europeo'],['Barco|(~10.000 km)'],['Puerto Antofagasta|o Iquique'],['Camión'],['Paranal: Instalación|Técnica del ELT','#1f3a2a']],[['Inspección y|recubrimiento'],['Camión a|Armazones'],['Montaje en|el ELT'],['Segmentos de|recambio','#2a2540']]);
    body=sec('Ejemplo real: segmentos del espejo M1','real',[
      li('Los primeros 18 segmentos del M1 se terminaron cerca de Poitiers (Francia), fueron por tierra al puerto de Le Havre y zarparon el 17 de diciembre de 2023','log_elt_seg'),
      li('Llegaron al puerto Antofagasta Terminal Internacional (ATI) y siguieron por tierra hasta Paranal, donde llegaron el 12 de enero de 2024 y fueron inspeccionados','log_elt_seg'),
      li('Los segmentos se recubren en la Instalación Técnica del ELT en Paranal antes de instalarse en la estructura','log_elt_coat'),
      li('Además de los 798 segmentos se fabrican 133 adicionales para poder rotarlos durante el recubrimiento','log_elt_seg')])
     +sec('Otras piezas','real',[
      li('Iquique Terminal Internacional (ITI) también desembarcó estructuras y equipos para el ELT','log_elt_iti'),
      li('Con el ELT hay envíos casi regulares de Europa a Chile y se gestionan bodegas en ambos lados','log_fl25')])
     +ESO_COMMON+'<h4>Ejemplo de repuestos críticos <span class="b esq">ESQ</span></h4>'+tab([['Segmento del M1','Óptica ELT','Europa (recambio en Paranal)','Rotación con segmentos extra'],['Actuador o sensor de borde del M1','Equipo ELT','Europa','Stock + envío'],['Pieza de la estructura o cúpula','Contratistas (construcción)','Europa','Envío marítimo'],['Instrumento (MICADO, METIS…)','Consorcios','Europa','Envío especial']])+ex+NOTPUB;
  }else if(id==='chajnantor'||id==='osf'){
    title=id==='osf'?'ALMA OSF':'ALMA y APEX (Llano de Chajnantor)';intro='ALMA es un proyecto de ESO, NRAO (Norteamérica) y NAOJ (Japón). Las antenas se mantienen en el OSF, a 2.900 m, y observan en el llano, a 5.000 m.';
    svg=flow([['Socios ESO /|NRAO / NAOJ'],['Puerto o|aeropuerto'],['Agente de|aduanas'],['OSF 2.900 m|taller y bodega','#1f3a2a'],['Transportador|Otto o Lore'],['AOS 5.000 m','#1f3a2a']],[['Pad de antena'],['Tier 1: cambio|de módulo'],['Tier 2-3:|reparación'],['Retorno al|socio dueño','#2a2540']]);
    body=sec('Transporte de antenas','real',[
      li('Dos transportadores, Otto y Lore, llevan las antenas por el camino de 28 km entre el OSF (2.900 m) y el llano de Chajnantor (5.000 m), y las mueven entre posiciones','log_alma_tr'),
      li('Cada uno mide 20 × 10 × 6 m, tiene 28 ruedas y pesa 130 toneladas vacío; anda a 20 km/h sin carga y a 12 km/h con una antena','log_alma_tr'),
      li('El traslado promedio del OSF al AOS es de unos 26 km y toma en promedio unas 5 horas','log_alma_5h'),
      li('Las antenas se arman y prueban a la altura más baja del OSF antes de subir al llano','log_alma_osf'),
      li('Cuando es necesario, las antenas bajan al OSF para mantención','log_almaosf')])
     +sec('Mantención en tres niveles','real',[
      li('Tier 1: se reemplaza el módulo de mayor nivel (LRU) por un repuesto, sobre todo por el personal de mantención en Chile. Tier 2: se reemplaza un subconjunto. Tier 3: reparación de componentes, sobre todo por el equipo dueño del diseño','log_alma3'),
      li('El mismo equipo compra, arma y prueba repuestos según las tasas de falla, repara lo devuelto y gestiona envíos entre NRAO, proveedores y Chile','log_alma3'),
      li('Existe un vehículo de servicio para los receptores, diseñado en Chile','log_fehv')])
     +sec('Aduana','real',[li('ESO licita el servicio de agente de aduanas para ESO y ALMA en Chile','log_cft')])
     +(id==='chajnantor'?'<p style="color:#9aa7b8;font-size:12px">APEX tiene su propia operación; su logística no está detallada públicamente.</p>':'')
     +'<h4>Ejemplo de repuestos críticos <span class="b esq">ESQ</span></h4>'+tab([['Módulo de receptor (banda)','Mantención en Chile (Tier 1)','Socio que lo diseñó','Cambio de LRU'],['Criostato del front-end','Equipo de front-end','Socios','Vehículo de servicio'],['Servomotor o encoder de antena','Mecánica en el OSF','Fabricante de la antena','Antena baja al OSF'],['Neumáticos o motores del transportador','Taller del OSF','Proveedor','Stock en el OSF']])+ex+NOTPUB;
  }else if(id==='ctao'){
    title='CTAO-Sur';intro='Observatorio en construcción a unos 10 km al sureste de Paranal, con 51 telescopios en unos 3 km². Usa la infraestructura de Paranal.';
    svg=flow([['Socios CTAO|(telescopios)'],['Barco o|avión'],['Agente de|aduanas'],['Paranal|(apoyo ESO)','#1f3a2a'],['~17 km de|caminos'],['Fundaciones|(más de 50)','#1f3a2a']],[]);
    body=sec('Construcción','real',[
      li('El contrato incluye más de 50 fundaciones para telescopios y unos 17 km de caminos que las conectan con las instalaciones de apoyo','log_ctao_c'),
      li('Se esperaba que esta obra civil tomara un año, para dar paso a los primeros telescopios','log_ctao_c'),
      li('La construcción de las fundaciones, a cargo de un consorcio de empresas chilenas, apunta a tener los primeros telescopios en Paranal a fines de 2026','log_ctao_gb'),
      li('El jefe de sitio de ESO gestiona contratos de caminos, fundaciones, edificios y red eléctrica','log_ctao_sm')])
     +'<p style="color:#9aa7b8;font-size:12px">La logística de envío de los telescopios y los repuestos de operación todavía no son públicos.</p>'+NOTPUB;
  }else if(id==='vitacura'){
    title='ESO Vitacura (Santiago)';intro='Sede de ESO en Chile: desde aquí se compran, importan y despachan las partes hacia los observatorios.';
    svg=flow([['Proveedores|(Chile y exterior)'],['Compras|Vitacura','#1f3a2a'],['Agente de|aduanas'],['Logística|Vitacura','#1f3a2a'],['Despacho'],['La Silla / Paranal|/ ALMA']],[]);
    body=sec('Compras y logística','real',[
      li('El departamento de compras tiene 18 personas, 9 de ellas en Vitacura','log_cp'),
      li('El grupo de logística gestiona importaciones y exportaciones, la llegada con transitarios, puertos y aeropuertos, y los documentos de aduana','log_import'),
      li('ESO licita servicios de agente de aduanas para ESO y ALMA, además de seguros de transporte y seguridad en Paranal','log_cft'),
      li('Con el ELT hay envíos casi regulares Europa-Chile y se gestionan bodegas en ambos lados','log_fl25')])+NOTPUB;
  }else{
    title='Paranal';intro='Cómo llegan las partes a Paranal y cómo se mantienen los telescopios.';
    svg=flow([['Proveedores'],['Puerto o|aeropuerto'],['Agente de|aduanas'],['Logística|Vitacura'],['Camión|o vuelo'],['Paranal','#1f3a2a']],[['Bodega central'],['Taller MSE'],['Telescopio'],['Retorno: reparación|y repuesto','#2a2540']]);
    body=ESO_COMMON+sec('En Paranal: bodega, talleres y mantención','real',[
      li('El departamento de mantención e ingeniería (MSE) tiene unas 80 personas en seis grupos y da soporte a los 4 UT, el VLTI con sus auxiliares, VST y VISTA','log_mse'),
      li('Un grupo de ingeniería mecánica de 19 personas mantiene los equipos mecánicos, de refrigeración y de manejo de carga pesada','log_pme'),
      li('El grupo de óptica (9 personas) hace la mantención en condiciones operativas (MCO) de toda la óptica, incluido el alineamiento y realuminizado de espejos','log_optics'),
      li('Paranal adoptó la metodología MCO tras 20 años de operación, como referencia para el ELT','log_mco'),
      li('Un grupo de apoyo y aseguramiento de calidad gestiona repuestos, planificación, el plan de mantención y la documentación','log_supp'),
      li('En 2012 el sitio tenía bodega central, bodegas secundarias, taller, instalación de nitrógeno líquido y central eléctrica','log_2012'),
      li('La logística de vida (alojamiento, comida, agua, vehículos) está en el equipo de Logística e Instalaciones; el agua llega en camión','log_tiny')])
     +'<h4>Ejemplo de repuestos críticos <span class="b esq">ESQ</span></h4>'+tab([['Recubrimiento de espejo (realuminizado)','Óptica Paranal','Local','Plan de MCO'],['Detector o criostato de instrumento','Instrumentación + proveedor','Europa','Envío internacional'],['Motor o rodamiento de montura','Mecánica','Mixto','Stock en bodega'],['Carro de un AT o láser LGS','MSE','Europa','Envío + stock']])+ex+NOTPUB;
  }
  $('modal').style.display='flex';
  $('mbody').innerHTML='<h3>Logística de repuestos y mantención · '+esc(title)+'</h3><p style="color:#9aa7b8">'+intro+' Según fuentes públicas; donde no hay dato público, se indica.</p>'+svg+body;
}
$('btnLog').onclick=openLog;


/* ----- Carrusel al pasar el mouse sobre un telescopio ----- */
const CAROUSEL={T36:[
 {t:'NGC 6781: burbuja cósmica',d:'Nebulosa planetaria en Águila. Imagen con EFOSC2 (filtros B, V, R, H-alfa y [OIII]) en el telescopio de 3,6 m.',img:'ngc6781-potw',src:'img_6781'},
 {t:'NGC 6188: nebulosa carmesí',d:'Nebulosa de emisión en Ara, a unos 4.000 años luz. Imagen de 1986 tomada con el 3,6 m.',img:'ngc6188-3-6-m',src:'img_6188'},
 {t:'Eta Carinae y la Nebulosa del Ojo de Cerradura',d:'Parte de la Nebulosa de Carina, a unos 7.500 años luz. Campo de unos 12,5 minutos de arco, con el 3,6 m.',img:'eta',src:'img_eta'},
 {t:'Nebulosa Omega (M17)',d:'Región de formación estelar en Sagitario, a unos 5.500 años luz. Imagen del 3,6 m de La Silla.',img:'omega-nebula',src:'img_omega'},
 {t:'Nebulosa de la Hélice (NGC 7293)',d:'Gran nebulosa planetaria en Acuario, a unos 700 años luz, una de las más cercanas a la Tierra.',img:'helix',src:'img_helix'}]};

CAROUSEL.UT1=[{t:'Guardería estelar IC 2944 (15 años del VLT)',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso1322a',src:'img_eso1322a'},
 {t:'Nebulosa del Casco de Thor',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso1238a',src:'img_eso1238a'},
 {t:'Galaxias en Virgo (NGC 4435/4438)',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso1131a',src:'img_eso1131a'},
 {t:'Centro de la Vía Láctea',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso0846a',src:'img_eso0846a'},
 {t:'Nebulosa Cabeza de Caballo',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso0202a',src:'img_eso0202a'}];
CAROUSEL.UT2=[{t:'Nebulosa Medusa',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso1520a',src:'img_eso1520a'},
 {t:'Glóbulo cometario CG4',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso1503a',src:'img_eso1503a'},
 {t:'Nebulosa planetaria ESO 378-1',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso1532a',src:'img_eso1532a'},
 {t:'Nebulosa planetaria Abell 33',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso1412a',src:'img_eso1412a'},
 {t:'Nube de formación estelar RCW 34',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso1521a',src:'img_eso1521a'}];
CAROUSEL.UT3=[{t:'Disco alrededor de AB Aurigae (SPHERE)',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; el instrumento indicado opera en esta unidad.',img:'eso2008a',src:'img_eso2008a'},
 {t:'Formación estelar de cerca',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso1109a',src:'img_eso1109a'},
 {t:'Cúmulo del Joyero',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso0940a',src:'img_eso0940a'},
 {t:'Eta Carinae',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso0817a',src:'img_eso0817a'},
 {t:'Júpiter con VISIR',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; el instrumento indicado opera en esta unidad.',img:'eso1623a',src:'img_eso1623a'}];
CAROUSEL.UT4=[{t:'Nebulosa de Orión en infrarrojo (HAWK-I)',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; el instrumento indicado opera en esta unidad.',img:'eso1625a',src:'img_eso1625a'},
 {t:'Nebulosa de Carina (HAWK-I)',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; el instrumento indicado opera en esta unidad.',img:'eso1208a',src:'img_eso1208a'},
 {t:'Galaxia espiral NGC 1232',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso9845d',src:'img_eso9845d'},
 {t:'Burbujas de estrellas nuevas',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso1903a',src:'img_eso1903a'},
 {t:'Galaxia de canto NGC 1055',d:'Imagen tomada con el VLT. El buscador de ESO no indica la unidad; se agrupa aquí para el carrusel.',img:'eso1707a',src:'img_eso1707a'}];
CAROUSEL.VISTA=[{t:'Nebulosa de la Llama',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con VISTA.',img:'eso0949a',src:'img_eso0949a'},
 {t:'Nebulosa de Orión en infrarrojo',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con VISTA.',img:'eso1006a',src:'img_eso1006a'},
 {t:'Nebulosa de la Hélice',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con VISTA.',img:'eso1205a',src:'img_eso1205a'},
 {t:'Nebulosa de la Laguna (M8)',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con VISTA.',img:'eso1101a',src:'img_eso1101a'},
 {t:'Cúmulo globular 47 Tucanae',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con VISTA.',img:'eso1302a',src:'img_eso1302a'}];
CAROUSEL.VST=[{t:'Nebulosa de Carina',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con VST.',img:'eso1250a',src:'img_eso1250a'},
 {t:'Cúmulo globular Omega Centauri',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con VST.',img:'eso1119b',src:'img_eso1119b'},
 {t:'Nebulosa de Orión y su cúmulo',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con VST.',img:'eso1723a',src:'img_eso1723a'},
 {t:'Galaxia del Triángulo (M33)',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con VST.',img:'eso1424a',src:'img_eso1424a'},
 {t:'Remanente de supernova de Vela',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con VST.',img:'eso2214a',src:'img_eso2214a'}];
CAROUSEL.ALMA=[{t:'Disco protoplanetario de HL Tauri',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con ALMA.',img:'eso1436a',src:'img_eso1436a'},
 {t:'Galaxias Antena (ALMA + Hubble)',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con ALMA. Combina datos de otros telescopios.',img:'eso1137a',src:'img_eso1137a'},
 {t:'Espiral alrededor de R Sculptoris',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con ALMA.',img:'eso1239a',src:'img_eso1239a'},
 {t:'Disco de TW Hydrae',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con ALMA.',img:'eso1611a',src:'img_eso1611a'},
 {t:'Burbuja alrededor de U Antliae',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con ALMA.',img:'eso1730a',src:'img_eso1730a'}];
CAROUSEL.ALMA12=[{t:'Sistema PDS 70',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con ALMA.',img:'eso2111b',src:'img_eso2111b'},
 {t:'Estrella HD101584',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con ALMA.',img:'eso2002a',src:'img_eso2002a'},
 {t:'Red interna de una guardería estelar',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con ALMA.',img:'eso1809a',src:'img_eso1809a'},
 {t:'Nacimiento de una estrella monstruo',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con ALMA.',img:'eso1331a',src:'img_eso1331a'},
 {t:'Campo Ultra Profundo del Hubble visto por ALMA',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con ALMA. Combina datos de otros telescopios.',img:'eso1633a',src:'img_eso1633a'}];
CAROUSEL.APEX=[{t:'Centaurus A (compuesto con APEX)',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con APEX. Combina datos de otros telescopios.',img:'eso0903a',src:'img_eso0903a'},
 {t:'Guarderías estelares brillantes (compuesto)',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con APEX. Combina datos de otros telescopios.',img:'eso0840a',src:'img_eso0840a'},
 {t:'Nubes frías de Carina',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con APEX.',img:'eso1145a',src:'img_eso1145a'},
 {t:'Filamento de formación estelar en Tauro',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con APEX.',img:'eso1209a',src:'img_eso1209a'},
 {t:'Formación estelar en la Nebulosa de Orión',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con APEX.',img:'eso1321a',src:'img_eso1321a'}];
CAROUSEL.DAN154=[{t:'Región de formación estelar NGC 6559',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con el telescopio danés de 1,54 m.',img:'eso1320a',src:'img_eso1320a'},
 {t:'Ballet de galaxias en interacción (NGC 1532)',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con el telescopio danés de 1,54 m.',img:'ngc1532',src:'img_ngc1532'},
 {t:'Galaxia distorsionada NGC 2442',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con el telescopio danés de 1,54 m.',img:'ngc2442',src:'img_ngc2442'},
 {t:'Nebulosa de la Tarántula',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con el telescopio danés de 1,54 m.',img:'tarantula',src:'img_tarantula'},
 {t:'Galaxia del Sombrero',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con el telescopio danés de 1,54 m.',img:'sombrero',src:'img_sombrero'}];
CAROUSEL.TRAPPIST=[{t:'Cometa ISON',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con TRAPPIST-Sur.',img:'potw1346a',src:'img_potw1346a'},
 {t:'Nebulosa de la Tarántula (primera luz)',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con TRAPPIST-Sur.',img:'eso1023a',src:'img_eso1023a'},
 {t:'Galaxia espiral M83 (primera luz)',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con TRAPPIST-Sur.',img:'eso1023d',src:'img_eso1023d'},
 {t:'Omega Centauri (primera luz)',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con TRAPPIST-Sur.',img:'eso1023c',src:'img_eso1023c'},
 {t:'Curva de luz del exoplaneta WASP-19b',d:'Imagen de ESO que aparece en la búsqueda de imágenes tomadas con TRAPPIST-Sur.',img:'eso1023f',src:'img_eso1023f'}];
CAROUSEL.EULER=[{t:'Curva de velocidad radial de Gliese 86 (gráfico)',d:'Gráfico científico (no es una foto) con datos de el telescopio Euler (espectrógrafo CORALIE), según la búsqueda de ESO.',img:'eso9855c',src:'img_eso9855c'},
 {t:'Espectro acústico de Alfa Centauri A (gráfico)',d:'Gráfico científico (no es una foto) con datos de el telescopio Euler (espectrógrafo CORALIE), según la búsqueda de ESO.',img:'eso0125b',src:'img_eso0125b'},
 {t:'HD 82943, sistema planetario resonante (gráfico)',d:'Gráfico científico (no es una foto) con datos de el telescopio Euler (espectrógrafo CORALIE), según la búsqueda de ESO.',img:'eso0114a',src:'img_eso0114a'},
 {t:'Oscilaciones de la gigante xi Hya (gráfico)',d:'Gráfico científico (no es una foto) con datos de el telescopio Euler (espectrógrafo CORALIE), según la búsqueda de ESO.',img:'eso0215a',src:'img_eso0215a'},
 {t:'Variación de velocidad de mu Arae (gráfico)',d:'Gráfico científico (no es una foto) con datos de el telescopio Euler (espectrógrafo CORALIE), según la búsqueda de ESO.',img:'eso0427b',src:'img_eso0427b'}];
CAROUSEL.AT1=[{t:'Superficie de la gigante roja π1 Gruis',d:'Células de convección en la superficie de otra estrella (PIONIER). Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso1741a',src:'img_eso1741a'},
 {t:'Superficie de Antares',d:'Mapa de la superficie de la supergigante (AMBER). Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso1726a',src:'img_eso1726a'},
 {t:'Eta Carinae en máxima resolución',d:'Región central donde chocan los vientos de dos estrellas (AMBER). Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso1637b',src:'img_eso1637b'},
 {t:'La estrella T Leporis',d:'Gigante rodeada por una capa de moléculas (AMBER). Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso0906a',src:'img_eso0906a'},
 {t:'Anillo de polvo de IRAS 08544-4431',d:'Disco de polvo alrededor de una estrella doble envejecida (PIONIER). Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso1608b',src:'img_eso1608b'}];
CAROUSEL.AT2=[{t:'Una gigante roja muda de piel',d:'Estrella gigante con material expulsado a su alrededor. Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'potw1807a',src:'img_potw1807a'},
 {t:'La hipergigante amarilla más grande',d:'Seguimiento en tres épocas de una hipergigante amarilla. Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'potw1740a',src:'img_potw1740a'},
 {t:'La estrella doble SS Leporis',d:'Una estrella que le roba material a su compañera, en tres fechas. Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso1148a',src:'img_eso1148a'},
 {t:'Disco de IRAS 13481-6124',d:'Disco alrededor de una estrella joven masiva. Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso1029b',src:'img_eso1029b'},
 {t:'Centro de la Nebulosa Toby Jug',d:'Región central de la nebulosa vista por interferometría. Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'toby-jug-nebula-vlti',src:'img_toby_jug_nebula_vlti'}];
CAROUSEL.AT3=[{t:'Estrellas en el centro de la Vía Láctea',d:'Estrellas orbitando el agujero negro Sgr A*, en cuatro fechas de 2021 (GRAVITY). Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso2119a',src:'img_eso2119a'},
 {t:'Estrellas alrededor de Sgr A*, junio 2021',d:'Un cuadro de la secuencia anterior (GRAVITY). Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso2119d',src:'img_eso2119d'},
 {t:'Estrellas alrededor de Sgr A*, julio 2021',d:'Otro cuadro de la misma secuencia (GRAVITY). Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso2119e',src:'img_eso2119e'},
 {t:'GRAVITY sigue a la estrella S2',d:'Esquema de la estrella S2 pasando junto al agujero negro. Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso1825f',src:'img_eso1825f'},
 {t:'Núcleo activo de Messier 77',d:'Vista cercana del núcleo de la galaxia (MATISSE). Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso2203b',src:'img_eso2203b'}];
CAROUSEL.AT4=[{t:'RS Ophiuchi en erupción',d:'La nova recurrente RS Ophiuchi durante su estallido (gráfico de datos). Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso0706c',src:'img_eso0706c'},
 {t:'Modelo de la cefeida L Carinae',d:'Imagen modelada a partir de datos del VLTI (modelo, no foto). Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso0609a',src:'img_eso0609a'},
 {t:'Primeros datos "3D" del VLTI',d:'Imagen en varias longitudes de onda de una estrella. Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'ann11002a',src:'img_ann11002a'},
 {t:'Región interna de la galaxia NGC 1068',d:'Acercamiento en tres escalas al núcleo de la galaxia. Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'phot-13-04',src:'img_phot_13_04'},
 {t:'La estrella doble HD 87643',d:'Sistema doble con una estrella rodeada de polvo. Imagen del VLTI (interferómetro que combina los AT y los UT); ESO no indica qué telescopios se usaron.',img:'eso0928c',src:'img_eso0928c'}];
CAROUSEL.MPG22=[
 {t:'Nebulosa de la Hélice',d:'Gran nebulosa planetaria en Acuario. Imagen obtenida con la cámara Wide Field Imager (WFI) del telescopio MPG/ESO de 2,2 m.',img:'eso0907a',src:'img_22a'},
 {t:'Centaurus A, vista profunda',d:'Galaxia peculiar con una banda de polvo; imagen amplia con la WFI del 2,2 m.',img:'eso1221a',src:'img_22b'},
 {t:'Messier 78',d:'Nebulosa de reflexión en Orión, vista con la WFI del 2,2 m.',img:'eso1105a',src:'img_22c'},
 {t:'NGC 2264 y el cúmulo del Árbol de Navidad',d:'Región de formación estelar en Monoceros, vista con la WFI del 2,2 m.',img:'eso0848a',src:'img_22d'},
 {t:'Cúmulo estelar Messier 7',d:'Cúmulo abierto brillante en Escorpio, visto con la WFI del 2,2 m.',img:'eso1406a',src:'img_22e'}];
CAROUSEL.NTT=[
 {t:'Nebulosa Omega (M17)',d:'Región de formación estelar en Sagitario, a unos 5.500 años luz. Compuesto de tres colores con EMMI en el NTT.',img:'eso0925a',src:'img_ntt1'},
 {t:'Cúmulo NGC 2100',d:'Cúmulo brillante en la Nube Mayor de Magallanes, a unos 170.000 años luz, cerca de la Nebulosa de la Tarántula. Imagen con EMMI en el NTT.',img:'eso1133a',src:'img_ntt2'},
 {t:'Región de formación estelar NGC 346',d:'Compuesto de rayos X (XMM-Newton), luz visible (NTT con EFOSC2) e infrarrojo (Spitzer). Está a unos 200.000 años luz.',img:'eso0834a',src:'img_ntt3'},
 {t:'Glóbulo de Bok B68',d:'Nube oscura a unos 500 años luz. Compuesto de luz visible e infrarroja con el VLT (FORS1) y el NTT (SOFI, banda K).',img:'eso0102b',src:'img_ntt4'},
 {t:'Nebulosa planetaria bipolar NGC 6537',d:'Nebulosa con forma de mariposa o reloj de arena, formada por una estrella tipo Sol al final de su vida. Imagen con EFOSC2 en el NTT.',img:'eso1338a',src:'img_ntt5'}];
(function(){
  const box=document.createElement('div');box.id='hovc';
  box.innerHTML='<button id="hcX" aria-label="Cerrar imágenes">✕</button><div id="hcT"></div><div id="hcW"><button id="hcP">‹</button><img id="hcI" alt=""><button id="hcN">›</button></div><div id="hcD"></div><div id="hcF"></div>';
  $('app')?$('app').appendChild(box):document.body.appendChild(box);
  let cur=null,idx=0,timer=null,hideT=null,trackT=null,pinned=false,lastPT='mouse';
  const show=i=>{const L=CAROUSEL[cur.id];idx=(i+L.length)%L.length;const it=L[idx];
    const im=$('hcI');im.style.opacity=0.35;im.onload=()=>{im.style.opacity=1};
    im.onerror=()=>{im.removeAttribute('src');im.alt='Imagen no disponible: abre la fuente'};
    im.src=CARIMG[it.img];
    $('hcT').textContent=it.t;$('hcD').textContent=it.d;
    $('hcF').innerHTML=(idx+1)+'/'+L.length+' · Crédito: ESO (CC BY 4.0) · <a target="_blank" rel="noopener" href="'+SRC[it.src][1]+'">fuente</a>'};
  const place=()=>{if(!cur||pinned)return;const v=new THREE.Vector3(cur.obj.position.x,cur.obj.position.y+(cur.lblY||40)+4,cur.obj.position.z).project(camera);
    const r=cv.getBoundingClientRect();let x=(v.x*0.5+0.5)*r.width+r.left,y=(-v.y*0.5+0.5)*r.height+r.top;
    if(cur.lbl&&cur.lbl.style.display!=='none'){const lb=cur.lbl.getBoundingClientRect();if(lb.width){x=lb.left+lb.width/2;y=lb.top-8}}
    if(y<290){box.classList.add('side');x=Math.min(innerWidth-330,x+150);y=Math.max(160,Math.min(innerHeight-160,y+120))}else{box.classList.remove('side');x=Math.max(170,Math.min(innerWidth-170,x))}
    box.style.left=x+'px';box.style.top=y+'px'};
  const open=a=>{clearTimeout(hideT);if(cur===a&&box.style.display==='block')return;cur=a;box.style.display='block';show(0);place();
    clearInterval(timer);timer=setInterval(()=>show(idx+1),4000);clearInterval(trackT);trackT=setInterval(place,60)};
  const closeNow=()=>{pinned=false;box.classList.remove('pin');box.style.display='none';cur=null;clearInterval(timer);clearInterval(trackT)};
  const close=()=>{if(pinned)return;hideT=setTimeout(()=>{box.style.display='none';cur=null;clearInterval(timer);clearInterval(trackT)},700)};
  box.addEventListener('pointerenter',()=>clearTimeout(hideT));box.addEventListener('pointerleave',close);
  $('hcX').onclick=e=>{e.stopPropagation();closeNow()};
  cv.addEventListener('pointerdown',()=>{if(pinned)closeNow()});
  $('hcP').onclick=()=>{show(idx-1);clearInterval(timer)};$('hcN').onclick=()=>{show(idx+1);clearInterval(timer)};
  /* el carrusel se abre solo al pasar sobre la etiqueta (nombre) del telescopio */
  /* carrusel también al pasar sobre el nombre (etiqueta) del telescopio */
  const lblAsset=el=>ALL_ASSETS.find(a=>a.lbl===el);
  setInterval(()=>{ALL_ASSETS.forEach(a=>{if(a.lbl&&CAROUSEL[a.id]&&!a.lbl.classList.contains('hc')){a.lbl.classList.add('hc');a.lbl.title='Ver imágenes tomadas con este telescopio'}})},800);
  /* en pantallas táctiles: al tocar la etiqueta, el carrusel queda fijo con botón ✕ (no se desvanece) */
  labelBox.addEventListener('pointerdown',e=>{lastPT=e.pointerType||'mouse'},true);
  labelBox.addEventListener('pointerover',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')return;const el=e.target.closest&&e.target.closest('.lbl.hc');if(!el)return;const a=lblAsset(el);if(a)open(a)});
  labelBox.addEventListener('pointerout',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')return;const el=e.target.closest&&e.target.closest('.lbl.hc');if(el&&cur)close()});
  labelBox.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('.lbl.hc');if(!el)return;const a=lblAsset(el);if(!a)return;
    if(lastPT==='touch'||lastPT==='pen'){pinned=false;cur=null;open(a);pinned=true;box.classList.add('pin');clearInterval(trackT)}
    selectAsset(a,true)});
})();

/* ----- Fuentes ----- */
$('btnSrc').onclick=()=>{const m=$('modal');m.style.display='flex';$('mbody').innerHTML='<h3>Fuentes</h3><ul>'+Object.keys(SRC).map(k=>'<li><a target="_blank" rel="noopener" href="'+SRC[k][1]+'">'+esc(SRC[k][0])+'</a> <small>['+k+']</small></li>').join('')+'</ul>'+
 '<h3>Cómo leer este gemelo</h3><p><span class="bd real">REAL</span> dato de fuente pública citada. <span class="bd sim">SIM</span> valor generado por el simulador (viento, humedad, seeing, salud, órdenes de trabajo, telemetría). <span class="bd esq">ESQ</span> geometría o posición esquemática/estimada: no es un plano a escala. Para usar datos reales de telemetría, impórtalos en la pestaña "Datos".</p>'};
$('mclose').onclick=()=>{$('modal').style.display='none'};

/* ----- Pestañas, toggles ----- */
document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x===t));document.querySelectorAll('.tp').forEach(p=>p.style.display=p.id===t.dataset.p?'block':'none')});
$('chkEltOpen')&&($('chkEltOpen').onchange=e=>{window.ELT_OPEN=e.target.checked});$('chkVeh')&&($('chkVeh').onchange=e=>{showVehicles=e.target.checked;if(!showVehicles){followV=null;hideVehicle()}});
$('chkLabels').onchange=e=>{showLabels=e.target.checked;labelBox.style.display=showLabels?'block':'none'};
$('chkShadow').onchange=e=>{renderer.shadowMap.enabled=e.target.checked;sunL.castShadow=e.target.checked;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})};
$('chkXray').onchange=e=>{xray=e.target.checked;xrayAll(xray);if(selA)renderPanel()};
$('q').oninput=e=>buildAssetList(e.target.value);
document.querySelectorAll('#scen button').forEach(b=>b.onclick=()=>setScenario(b.dataset.s));
$('btnReset').onclick=()=>{explode.target=0;selA=null;updateBox();renderPanel();flyTo(new THREE.Vector3(...CUR.camAbs.p),new THREE.Vector3(...CUR.camAbs.t),2.5)};
$('btnShot').onclick=()=>{renderer.render(scene,camera);const m=$('modal');m.style.display='flex';$('mbody').innerHTML='<h3>Captura</h3><p>Haz clic derecho (o mantén presionado) sobre la imagen para guardarla.</p><img style="max-width:100%;border-radius:8px" src="'+cv.toDataURL('image/png')+'">'};

/* ----- Bucle ----- */
let last=performance.now(),fpsAcc=0,fpsN=0,uiAcc=0;
const wv=new THREE.Vector3();
function resize(){const w=cv.clientWidth,h=cv.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
window.addEventListener('resize',resize);
function frame(now){
  const dt=Math.min(0.1,(now-last)/1000);last=now;
  if(CLK.play){CLK.hour+=dt*CLK.speed/3600;if(CLK.hour>=24){CLK.hour-=24;CLK.day++}}
  const sun=sunState(),T=clockT();
  updateSky(sun);updateAssets(dt,sun,T);applyExplodeFrame(dt);
  // vehículos
  vehicles.forEach((v,i)=>{v.g.visible=showVehicles&&!(v.dayOnly&&SUN_ALT<-0.02);if(!v.g.visible&&followV===v){followV=null;hideVehicle()}v.t=(v.t+v.sp*dt*0.6)%1;const curv=(v.onRoad?road:inner).cur;const t=v.onRoad?1-v.t:v.t;const p=curv.getPoint(t),tg=curv.getTangent(t);
    const dx=v.onRoad?-tg.x:tg.x,dz=v.onRoad?-tg.z:tg.z;const L=Math.hypot(dx,dz)||1;
    const h0=heightAt(p.x,p.z),hf=heightAt(p.x+dx/L*v.len*0.5,p.z+dz/L*v.len*0.5),hb=heightAt(p.x-dx/L*v.len*0.5,p.z-dz/L*v.len*0.5);
    v.g.position.set(p.x,(hf+hb)/2+0.15,p.z);v.g.rotation.set(0,Math.atan2(-dz,dx),0,'YXZ');v.g.rotateZ(Math.atan2(hf-hb,v.len));
    const segLen=curv.getLength?curv.getLength():1000;const ms=v.sp*0.6*segLen;v.kmh=Math.min(v.vmax,ms*3.6/ (typeof SPEED!=='undefined'?Math.max(1,SPEED/60):1));
    v.W.forEach(w=>{w.children.forEach(c=>c.rotation.y-=ms*dt/0.45)});
    if(v.bc)v.bc.material.color.set(((performance.now()/400|0)%2)?'#ff9a1f':'#5a3300');
    if(followV===v){const d=new THREE.Vector3().subVectors(camera.position,controls.target);controls.target.lerp(new THREE.Vector3(p.x,v.g.position.y+2,p.z),0.2);camera.position.copy(controls.target).add(d)}});
  // cámara
  if(fly){fly.k+=dt/fly.dur;const k=easeIO(clamp(fly.k,0,1));camera.position.lerpVectors(fly.p0,fly.p1,k);controls.target.lerpVectors(fly.t0,fly.t1,k);if(fly.k>=1)fly=null}
  controls.update();{const cx=camera.position.x,cz=camera.position.z;const gy=Math.max(heightAt(cx,cz),heightAt(cx+6,cz),heightAt(cx-6,cz),heightAt(cx,cz+6),heightAt(cx,cz-6))+5;if(camera.position.y<gy){camera.position.y=gy}if(CUR){const L=CUR.world*0.48;controls.target.x=clamp(controls.target.x,-L,L);controls.target.z=clamp(controls.target.z,-L,L)}}
  // labels (con anti-solape)
  if(showLabels){const cand=[];ALL_ASSETS.forEach(a=>{if(!a.lbl)return;if(!a.obj.visible){a.lbl.style.display='none';return}
    wv.set(a.obj.position.x,a.obj.position.y+(a.lblY||14),a.obj.position.z);
    const d=wv.distanceTo(camera.position);wv.project(camera);
    const on=wv.z<1&&wv.z>-1&&Math.abs(wv.x)<1.05&&Math.abs(wv.y)<1.05&&d<(selA===a?4000:1400)&&d>12;
    if(!on){a.lbl.style.display='none';return}
    cand.push({a,d,x:(wv.x*0.5+0.5)*cv.clientWidth,y:(-wv.y*0.5+0.5)*cv.clientHeight,pr:selA===a?0:({eso:1,radio:1,cons:1,survey:1,hosted:2,vlti:2,office:2,energy:3,historic:4,lodging:5,monitor:5,support:6}[a.cat]||6)})});
    cand.sort((p,q)=>p.pr-q.pr||p.d-q.d);const placed=[];
    cand.forEach(c=>{const w=c.a.lbl.textContent.length*6+14,h=18;const r={x0:c.x-w/2,x1:c.x+w/2,y0:c.y-h,y1:c.y};
      const hit=c.pr>0&&placed.some(p=>!(r.x1<p.x0||r.x0>p.x1||r.y1<p.y0||r.y0>p.y1));
      if(hit){c.a.lbl.style.display='none';return}placed.push(r);
      c.a.lbl.style.display='block';c.a.lbl.style.transform='translate(-50%,-100%) translate('+c.x.toFixed(0)+'px,'+c.y.toFixed(0)+'px)';c.a.lbl.style.opacity=clamp(1.2-c.d/1400,0.4,1);c.a.lbl.classList.toggle('sel',selA===c.a)})}
  if(boxHelper&&selA&&(explode.asset===selA||true)){boxHelper.box.setFromObject(selA.obj)}
  // HUD
  uiAcc+=dt;if(uiAcc>0.4){uiAcc=0;updateHUD(sun,T);if(selA&&(selA.scope||selA.cat==='energy'||selA.sensors||selP))liveRefresh()}
  fpsAcc+=dt;fpsN++;if(fpsAcc>1){$('fps').textContent=Math.round(fpsN/fpsAcc)+' fps';fpsAcc=0;fpsN=0}
  renderer.render(scene,camera);requestAnimationFrame(frame);
}
function updateHUD(sun,T){
  {const d=simUTC();$('clock').textContent=d.toLocaleDateString('es-CL',{day:'2-digit',month:'short',year:'numeric',timeZone:'America/Santiago'})+' · '+d.toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',timeZone:'America/Santiago'})+' (hora de Chile)';$('clock').title='Hora solar del sitio: '+hhmm(CLK.hour)}
  $('tslider').value=CLK.hour/24*100;
  const alt=sun.alt/D2R;const ph=alt>0?'Día':alt>-6?'Crepúsculo civil':alt>-12?'Crepúsculo náutico':alt>-18?'Crepúsculo astronómico':'Noche astronómica';
  $('sunst').textContent=ph+' · Sol '+alt.toFixed(1)+'°';
  const v=t=>siteVal(t,T,sun.alt);
  $('hud').innerHTML=CUR.hud.map(t=>{const r=v(t),d=SITE_TAGS[t];return '<div class="'+(r.real?'r':'s')+'" title="'+(r.real?'REAL: dato de fuente externa':'SIM: valor simulado')+'"><small>'+d.n+'</small><b>'+fmt(r.v,d.d)+'<em> '+d.u+'</em></b>'+'</div>'}).join('')+(()=>{const L=liveWx();if(L){const d=new Date(L.ts);return '<div class="wxsrc" title="Datos de modelo meteorológico para las coordenadas del sitio; no son mediciones de la estación de ESO"><small>Tiempo real</small><b>Open-Meteo</b><em>'+d.toLocaleTimeString('es-CL',{hour:'2-digit',minute:'2-digit',timeZone:'America/Santiago'})+'</em></div>'}return ''})();
  const n=ALL_ASSETS.filter(a=>a.scope&&a.st!=='bld'&&a.obj.visible),o=n.filter(a=>a.status==='Observando').length;
  $('obs').textContent=n.length?o+' de '+n.length+' telescopios observando':CUR.note||'';
}
function liveRefresh(){
  const a=selA;if(!a)return;const T=clockT(),sun=sunState();
  document.querySelectorAll('#panel [data-sp]').forEach(el=>{const t=SITE_TAGS[el.dataset.sp],r=siteVal(el.dataset.sp,T,sun.alt);el.querySelector('b').innerHTML=fmt(r.v,t.d)+' <em>'+t.u+'</em>'});
  if(selP){document.querySelectorAll('#panel .sen').forEach(el=>{const s=selP.sensors.find(q=>q.tag===el.dataset.tag);if(!s)return;const r=sensorValue(s,a,T,sun.alt);el.querySelector('b').innerHTML=fmt(r.v,s.dec!==undefined?s.dec:1)+' <em>'+s.unit+'</em> '+(r.real?badge('real'):'');el.querySelector('.bar u').style.width=clamp((r.v-s.min)/(s.max-s.min)*100,0,100)+'%'})}
  const st=document.querySelector('#panel .stl');if(st&&a.scope)st.innerHTML='<i style="background:'+ST[a.st][1]+'"></i>'+ST[a.st][0]+' · <b>'+esc(a.status||'-')+'</b> '+badge('sim');
  const cov=$('cov');if(cov)cov.textContent=clamp(siteVal('PV-POWER',T,sun.alt).v/siteVal('SITE-LOAD',T,sun.alt).v*100,0,100).toFixed(0)+' %';
  drawSpark();
}

/* ----- Sitios y mapa ----- */
window.siteUI=function(S){
  tourStop();TOUR=S.tour||LS_TOUR;window.TL=S.events||LS_EV;
  $('year').min=S.years[0];$('year').value=2026;$('yl').textContent='Hoy';
  $('selSite').value=S.id;$('siteName').textContent=S.name;$('siteSub').textContent=S.sub||'';
  $('scnote').textContent=S.note||'';
  buildLayers();buildAssetList($('q').value);renderTimeline();renderAlerts();renderPanel();
  document.querySelectorAll('.sitebtn').forEach(b=>b.classList.toggle('on',b.dataset.s===S.id));
  $('mapov').style.display='none';
};
function buildMapUI(){
  const box=$('sitecards');box.innerHTML='';
  MAPSITES.forEach(m=>{const S=SITES_ALL[m.id];const d=document.createElement('div');d.className='sitebtn';d.dataset.s=m.id;
    d.innerHTML='<b>'+esc(m.short)+'</b><small>'+esc(m.desc)+'</small>';d.onclick=()=>{loadSite(m.id)};box.appendChild(d)});
  document.querySelectorAll('.mdot,.mlab').forEach(e=>e.onclick=()=>loadSite(e.dataset.s));
}
$('btnMap').onclick=()=>{$('mapov').style.display=$('mapov').style.display==='flex'?'none':'flex'};
$('mapclose').onclick=()=>{$('mapov').style.display='none'};
$('selSite').onchange=e=>loadSite(e.target.value);

/* ----- Inicio ----- */
wireTime();buildMapUI();loadSite('lasilla');resize();
$('mapov').style.display='flex';
$('loading').style.display='none';
requestAnimationFrame(frame);
window.__twin={ALL_ASSETS,vehicles,showVehicle,selectAsset,flyTo,CLK,explode,scene,camera,controls,renderer,loadSite,SITES_ALL,get CUR(){return CUR},get ALERTS(){return ALERTS}};

/* ----- Ficha de vehículo (SIM) ----- */
function hideVehicle(){const c=document.getElementById('vehCard');if(c)c.style.display='none';followV=null}
function showVehicle(v){let c=document.getElementById('vehCard');
  if(!c){c=document.createElement('div');c.id='vehCard';document.body.appendChild(c)}
  c.innerHTML='<div class="vh"><b>'+v.tipo+'</b> <span class="b sim">SIM</span><span class="x">✕</span></div><div class="vd">'+v.desc+'</div><div class="vs">Velocidad simulada: <b class="kmh">–</b> km/h · Límite interno supuesto: '+v.vmax+' km/h</div><div class="vb"><button class="fl">Seguir</button></div><div class="vn">Modelo esquemático; recorrido y velocidad simulados, no hay seguimiento real de vehículos.</div>';
  c.style.display='block';
  c.querySelector('.x').onclick=hideVehicle;
  c.querySelector('.fl').onclick=()=>{if(followV===v){followV=null;c.querySelector('.fl').textContent='Seguir'}else{followV=v;const p=v.g.position;flyTo(new THREE.Vector3(p.x+v.len*2.2,p.y+v.len*1.2,p.z+v.len*2.2),new THREE.Vector3(p.x,p.y+2,p.z),1.0);setTimeout(()=>{if(followV===v)c.querySelector('.fl').textContent='Dejar de seguir'},50)}};
  clearInterval(c._t);c._t=setInterval(()=>{const k=c.querySelector('.kmh');if(k)k.textContent=Math.round(v.kmh)},500);
}

/* ----- controles para teléfono ----- */
(function(){const B=document.body;const tgl=(c,on)=>B.classList.toggle(c,on);
  const mm=$('mMenu'),ml=$('mLayers'),mc=$('mClose');
  $('mMap')&&($('mMap').onclick=e=>{e.stopPropagation();tgl('mopen',false);$('btnMap').click()});
  if(mm)mm.onclick=e=>{e.stopPropagation();tgl('mleft',false);tgl('mopen')};
  if(ml)ml.onclick=e=>{e.stopPropagation();tgl('mopen',false);tgl('mleft')};
  if(mc)mc.onclick=()=>{selA=null;updateBox();renderPanel()};
  document.querySelectorAll('#tbtns button').forEach(b=>b.addEventListener('click',()=>tgl('mopen',false)));
  $('cv')&&$('cv').addEventListener('pointerdown',()=>{tgl('mopen',false)});
  if(typeof ResizeObserver!=='undefined'&&$('cv'))new ResizeObserver(()=>resize()).observe($('cv'));
  const setBH=()=>{const b=$('bot');if(b)document.documentElement.style.setProperty('--botH',b.offsetHeight+'px')};
  window.addEventListener('resize',setBH);setTimeout(setBH,300);setInterval(setBH,2000);
})();
