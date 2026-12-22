'use strict';
/* ===== Utilidades, fuentes, simulación y terreno ===== */
const SRC = {
  travel:['ESO - Travel to La Silla','https://eso.org/public/about-eso/travel/lasilla/'],
  about:['ESO - About La Silla','https://eso.org/sci/facilities/lasilla/site/aboutls.html'],
  ntt:['ESO - NTT','https://www.eso.org/public/teles-instr/lasilla/ntt/'],
  t36:['ESO - 3.6 m (ficha)','https://elt.eso.org/public/teles-instr/lasilla/36'],
  t36ov:['ESO - 3.6 m overview','https://eso.org/sci/facilities/lasilla/telescopes/3p6/overview.html'],
  t36p:['ESO - 3.6 m','https://eso.org/sci/facilities/lasilla/telescopes/3p6/'],
  soxs:['ESO - Anuncio SOXS (16-dic-2025)','https://eso.org/public/announcements/ann25011'],
  soxsarx:['SOXS operational modes (arXiv 2012.12736)','https://arxiv.org/pdf/2012.12736'],
  summary:['ESO - Resumen de instrumentos P118','https://www.eso.org/sci/facilities/lasilla/cfp/cfp118/instrument_summary.html'],
  national:['ESO - Telescopios nacionales y de proyecto','https://www.eso.org/sci/facilities/lasilla/telescopes/national.html'],
  map:['ESO - Plano general de La Silla','https://www.hq.eso.org/public/archives/maps/pdf/map_0002.pdf'],
  solar:['ESO - Planta solar (2016)','https://www.eso.org/public/announcements/ann16065/'],
  trappist:['ESO - TRAPPIST (eso1023)','https://eso.org/public/news/eso1023/'],
  trappist2:['ESO - TRAPPIST-Sur','https://elt.eso.org/public/teles-instr/lasilla/trappist'],
  extra:['ESO - ExTrA (potw2341a)','https://eso.org/public/images/potw2341a'],
  blackgem:['BlackGEM (arXiv 2405.18923)','https://arxiv.org/abs/2405.18923'],
  euler:['Wikipedia - Euler 1,2 m','https://en.wikipedia.org/wiki/Swiss_1.2-metre_Leonhard_Euler_Telescope'],
  harps10:['ESO - 10 años de HARPS','https://eso.org/public/announcements/ann13075/'],
  harpsw:['Wikipedia - HARPS','https://www.wikipedia.org/wiki/HARPS'],
  messenger:['The Messenger 195 - ESO en los 2030','https://www.eso.org/sci/publications/messenger/archive/no.195-sep25/messenger-no195-7-12.pdf'],
  decom:['ESO - Telescopios de La Silla (dados de baja)','https://www.hq.eso.org/sci/facilities/lasilla/telescopes.html'],
  wiki:['Wikipedia - La Silla Observatory','https://en.wikipedia.org/wiki/La_Silla_Observatory'],
  light:['ESO - La Silla cumple 50 (eso1906)','https://eso.org/public/news/eso1906/'],
  instr:['ESO - Instrumentación La Silla','https://eso.org/sci/facilities/lasilla/instruments.html'],
  potw:['ESO - Tres telescopios distintos (potw1219b)','https://www.eso.org/public/images/potw1219b/'],
  recent:['ESO - Cambios recientes La Silla','https://eso.org/sci/facilities/lasilla/cfp/recent-changes.html'],
  seeing:['ESO - Seeing en La Silla','https://eso.org/gen-fac/pubs/astclim/lasilla/seeing'],
  comms:['ESO - Comunicaciones','https://eso.org/sci/facilities/lasilla/site/communications.html'],
  national22:['ESO - 2,2 m MPG/ESO','https://www.eso.org/sci/facilities/lasilla/telescopes/2p2/'],
  tarot:['ESO - TAROT','https://www.eso.org/sci/facilities/lasilla/telescopes/national.html'],
  mpg:['ESO - La Silla (Wide Field Imager)','https://eso.org/public/teles-instr/lasilla/'],
  tercera:['La Tercera - La Silla, el observatorio donde empezó todo','https://www.latercera.com/que-pasa/noticia/la-silla-observatorio-donde-empezo/745118/']
};

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function hash(n){n=Math.sin(n*127.1+311.7)*43758.5453;return n-Math.floor(n)}
function hstr(s){let h=7;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%100003;return h}
function vnoise(x){const i=Math.floor(x),f=x-i;return lerp(hash(i),hash(i+1),f*f*(3-2*f))}
const D2R=Math.PI/180;

/* ----- Reloj simulado ----- */
const CLK=(()=>{const n=new Date();let h=n.getUTCHours()+n.getUTCMinutes()/60+n.getUTCSeconds()/3600-4.7;let b=Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate());if(h<0){h+=24;b-=864e5}return {day:0,hour:h,speed:1,play:true,base:new Date(b)}})();
const SOLAR_OFF=4.7;function simUTC(){return new Date(CLK.base.getTime()+(CLK.day*24+CLK.hour+SOLAR_OFF)*36e5)}
function syncNow(){const n=new Date();let h=n.getUTCHours()+n.getUTCMinutes()/60+n.getUTCSeconds()/3600-SOLAR_OFF;let b=Date.UTC(n.getUTCFullYear(),n.getUTCMonth(),n.getUTCDate());if(h<0){h+=24;b-=864e5}CLK.base=new Date(b);CLK.day=0;CLK.hour=h}
let LAT=-29.2575*D2R;let SITE=null;const CLIM={w:0,t:0,rh:0,pwv:1.2,seeing:0,sqm:0};
function clockT(){return CLK.day*24+CLK.hour}
function dateLabel(){const d=new Date(CLK.base.getTime()+CLK.day*864e5);return d.toLocaleDateString('es-CL',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'})}
function sunState(){
  const d=new Date(CLK.base.getTime()+CLK.day*864e5);
  const N=Math.floor((d-Date.UTC(d.getUTCFullYear(),0,0))/864e5);
  const dec=-23.44*D2R*Math.cos(2*Math.PI*(N+10)/365);
  const H=(CLK.hour-12)*15*D2R;
  const sinAlt=Math.sin(LAT)*Math.sin(dec)+Math.cos(LAT)*Math.cos(dec)*Math.cos(H);
  const alt=Math.asin(sinAlt);
  const As=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(LAT)-Math.tan(dec)*Math.cos(LAT)); // desde el sur hacia el oeste
  const az=As+Math.PI; // desde el norte
  const dir=new THREE.Vector3(Math.cos(alt)*Math.sin(az),Math.sin(alt),-Math.cos(alt)*Math.cos(az));
  return {alt,az,dir,dec};
}

/* ----- Escenarios y datos reales importados ----- */
const SCEN={wind:0,hum:0,cloud:0,name:'normal'};
const REAL={}; // tag -> {v, unit}

/* ----- Telemetría simulada (SIM) del sitio ----- */
function cloudAt(T){{const L=liveWx();if(L)return clamp(L.cl+SCEN.cloud,0,1)}return clamp((vnoise(T*0.11+3)-0.62)*2.6,0,1)*0.9+SCEN.cloud}
function windAt(T){
  let w=5.5+3.2*vnoise(T*0.6)+2.2*Math.sin(T/24*6.283+1.2)+1.5*vnoise(T*3.1+9);
  const g=vnoise(T*0.35+40); if(g>0.82) w+= (g-0.82)*55; // ráfagas esporádicas
  return Math.max(0,w+SCEN.wind+CLIM.w);
}
function tempAt(T){return CLIM.t+13.5+7.5*Math.sin((T%24-9.5)/24*6.283)+0.8*vnoise(T*0.5)}
function rhAt(T){return clamp(CLIM.rh+32+22*Math.sin((T%24-21)/24*6.283)+10*vnoise(T*0.4+7)+SCEN.hum,5,99)}
function seeingAt(T){return clamp(CLIM.seeing+0.85+0.28*vnoise(T*1.3+5)+0.12*Math.sin(T/24*6.283),0.5,2.2)+SCEN.wind*0.01}
function sqmAt(sunAlt,T){const base=21.55+CLIM.sqm-0.15*vnoise(T)-cloudAt(T)*0.6;const tw=smooth(-18*D2R,0.5*D2R,sunAlt);return lerp(base,9.5,tw)}
function pvAt(sunAlt,T){return Math.max(0,1450*Math.pow(Math.max(0,Math.sin(sunAlt)),1.05)*(1-0.75*cloudAt(T)))}
function loadAt(T){return 880+90*Math.sin((T%24-14)/24*6.283)+30*vnoise(T*0.8)}
const SITE_TAGS={
  'SITE-WIND':{n:'Viento',u:'m/s',f:(T)=>windAt(T),d:1},
  'SITE-TEMP':{n:'Temperatura',u:'°C',f:(T)=>tempAt(T),d:1},
  'SITE-RH':{n:'Humedad relativa',u:'%',f:(T)=>rhAt(T),d:0},
  'SITE-SEEING':{n:'Seeing (DIMM)',u:'"',f:(T)=>seeingAt(T),d:2},
  'SITE-SQM':{n:'Brillo de cielo (SQM)',u:'mag/arcsec²',f:(T,s)=>sqmAt(s,T),d:2},
  'PV-POWER':{n:'Potencia solar',u:'kW',f:(T,s)=>pvAt(s,T),d:0},
  'SITE-LOAD':{n:'Consumo del sitio',u:'kW',f:(T)=>loadAt(T),d:0},
  'SITE-PWV':{n:'Vapor de agua (PWV)',u:'mm',f:(T)=>clamp(CLIM.pwv*(0.55+0.9*vnoise(T*0.15+11))+SCEN.hum*0.04,0.15,12),d:2},
  'SITE-OCC':{n:'Ocupación de oficinas',u:'%',f:(T)=>{const h=T%24,dd=Math.floor(T/24)%7;const wk=dd<5?1:0.12;return clamp(wk*(80*smooth(7,10,h)*(1-smooth(17,20,h)))+6+3*vnoise(T),2,100)},d:0},
  'SITE-PROG':{n:'Avance de obra (SIM)',u:'%',f:(T)=>SITE&&SITE.progress?SITE.progress()*100:0,d:1}
};
/* ----- Tiempo real desde Open-Meteo (solo funciona en un sitio web propio, p. ej. Netlify; dentro de Claude la página no puede salir a internet) ----- */
const LIVE={};let LIVE_TIMER=null;
function liveWx(){if(!SITE)return null;const L=LIVE[SITE.id];if(!L)return null;const dt=Math.abs(simUTC().getTime()-Date.now());if(dt>90*60e3)return null;if(Date.now()-L.got>45*60e3)return null;return L}
async function fetchWx(S){if(!S||S.lat===undefined||typeof fetch!=='function')return;
  const url='https://api.open-meteo.com/v1/forecast?latitude='+S.lat+'&longitude='+S.lon+'&elevation='+(S.alt||'')+'&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_gusts_10m,cloud_cover&wind_speed_unit=ms&timezone=UTC';
  try{const ctl=typeof AbortController!=='undefined'?new AbortController():null;const to=setTimeout(()=>ctl&&ctl.abort(),8000);
    const r=await fetch(url,{cache:'no-store',signal:ctl?ctl.signal:undefined});clearTimeout(to);if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();const c=j.current;if(!c)throw new Error('sin datos');
    LIVE[S.id]={'SITE-WIND':c.wind_speed_10m,'SITE-TEMP':c.temperature_2m,'SITE-RH':c.relative_humidity_2m,gust:c.wind_gusts_10m,cl:(c.cloud_cover||0)/100,ts:Date.parse(c.time+'Z')||Date.now(),got:Date.now()};LIVE_ERR=null}
  catch(e){LIVE_ERR=String(e&&e.message||e)}}
let LIVE_ERR=null;
function startLiveWx(S){clearInterval(LIVE_TIMER);fetchWx(S);LIVE_TIMER=setInterval(()=>fetchWx(SITE),10*60e3)}
function siteVal(tag,T,sunAlt){const t=SITE_TAGS[tag];if(REAL[tag]!==undefined)return {v:REAL[tag],real:true};{const L=liveWx();if(L&&L[tag]!==undefined&&L[tag]!==null)return {v:L[tag],real:true,live:true}}return {v:t.f(T,sunAlt),real:false}}
function genSensor(tag,nom,amp,T,period){return nom+amp*(vnoise(T*(period||2)+hstr(tag))-0.5)*2}

/* ----- Terreno ----- */
const PADS=[];
function addPad(x,z,r){PADS.push({x,z,r,y:baseH(x,z)})}
let BASEH=null;
function baseH(x,z){if(BASEH)return BASEH(x,z);return baseLS(x,z)}
function baseLS(x,z){
  const rr=Math.hypot(x/560,z/500);
  let h=92*Math.exp(-rr*rr*1.7);
  h+=26*Math.exp(-((x+280)**2+(z-40)**2)/(2*130*130))+22*Math.exp(-((x-300)**2+(z+30)**2)/(2*150*150));
  h-=18*Math.exp(-(x*x+(z+10)**2)/(2*90*90))*0.5;
  h+=5*Math.sin(x*0.011+1.3)*Math.cos(z*0.009)+3*Math.sin(x*0.027+z*0.021)+1.5*Math.sin(x*0.07-z*0.05);
  const r=Math.hypot(x,z);
  h+=150*smooth(560,980,r)*(0.55+0.45*Math.sin(x*0.004+z*0.0031+2)*Math.cos(z*0.0047-x*0.0021));
  h+=40*smooth(300,900,Math.hypot(x+300,z-300))*0.0;
  return h-6;
}
function heightAt(x,z){
  let h=baseH(x,z);
  for(const p of PADS){
    const d=Math.hypot(x-p.x,z-p.z);
    if(d<p.r*1.9){const t=d<p.r?1:1-smooth(p.r,p.r*1.9,d);h=lerp(h,p.y,t)}
  }
  return h;
}
