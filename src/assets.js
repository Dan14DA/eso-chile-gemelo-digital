'use strict';
/* ===== Definición de activos del complejo (disposición ESQUEMÁTICA, no georreferenciada) ===== */
const CATS={
  eso:{n:'Telescopios ESO',c:'#6fb3d9'},hosted:{n:'Telescopios alojados',c:'#d9a66f'},historic:{n:'Históricos / dados de baja',c:'#9a9aa5'},
  support:{n:'Soporte técnico',c:'#7bd19a'},lodging:{n:'Alojamiento y vida de sitio',c:'#c9b27b'},energy:{n:'Energía',c:'#e6d35a'},monitor:{n:'Monitoreo del sitio',c:'#d97bb6'}
};
const ST={op:['Operativo','#4caf7d'],dec:['Dado de baja','#9a9aa5'],tbc:['Estado por confirmar','#d9a66f'],bld:['En construcción','#7aa2d9']};
CATS.radio={n:'Radiotelescopios',c:'#6fd9c9'};CATS.vlti={n:'VLTI y auxiliares',c:'#8fa8ff'};CATS.cons={n:'En construcción',c:'#c58bd9'};CATS.office={n:'Oficinas y campus',c:'#a9b8d6'};CATS.survey={n:'Telescopios de rastreo',c:'#e0a85a'};

function hostedFacts(){}
const LS_DEFS=[
 // ---- ESO
 {id:'T36',name:'Telescopio ESO 3,6 m',cat:'eso',x:438,z:484,r:24,start:1977,yv:1,st:'op',scope:true,wl:18,label:1,build:()=>buildT36(),
  real:[['Primario de 3,57 m en sílice fundida; diseño Cassegrain, montura de herradura/horquilla','t36'],['Opera desde 1977; actualizado en 1999; nueva celda del secundario en 2004','t36ov'],['Recinto: 31,1 m de diámetro y 41,2 m de alto','t36'],['La cúpula debe cerrarse con viento > 18 m/s (regla usada en el gemelo)','t36ov'],['Calidad de imagen en el cenit mejor que 0,2″','t36ov'],['HARPS 378-691 nm (R≈120.000) y NIRPS 971-1854 nm (R≈84.000), operables a la vez','summary'],['Hacia 2013 HARPS había descubierto casi dos tercios de los exoplanetas confirmados con masa menor a Neptuno','harps10']]},
 {id:'NTT',name:'NTT - New Technology Telescope 3,58 m',cat:'eso',x:91,z:190,r:16,start:1989,yv:1,st:'op',scope:true,wl:20,label:1,build:()=>buildNTT(),
  real:[['Primario de 3,58 m (ZeroDur), Ritchey-Chrétien altacimutal con óptica activa','ntt'],['Primera luz: 23 de marzo de 1989','ntt'],['Recinto octogonal compacto (aprox. 18 m de alto y 17 m de diámetro) con aletas de ventilación','ntt'],['SOXS (350-2000 nm) realizó sus primeras observaciones; anuncio del 16-dic-2025','soxs'],['ULTRACAM: hasta 300 Hz, campo de 6\'','summary'],['EFOSC2 se retirará cuando SOXS opere de forma estable','recent']]},
 {id:'MPG22',name:'Telescopio MPG/ESO 2,2 m',cat:'eso',x:35,z:165,r:12,start:1984,yv:1,st:'op',scope:true,wl:16,label:1,build:()=>build22(),
  real:[['En operación desde 1984; operado por ESO hasta 2013','national22'],['Desde fines de oct-2013 lo opera y mantiene la Max-Planck-Gesellschaft','national'],['Ritchey-Chrétien en montura de horquilla, construido por Zeiss','national'],['Alberga la cámara Wide Field Imager de 67 Mpx','mpg'],['Video oficial de ESO sobre este telescopio (parte 1; la parte 2 está en Fuentes)','vid_22a']],note:'Diámetro exacto del primario (2,2 m por nombre) e instrumentación actual por confirmar.'},
 // ---- alojados
 {id:'EULER',name:'Telescopio Suizo Euler 1,2 m',cat:'hosted',x:290,z:302,r:9,start:1998,yv:1,st:'op',scope:true,wl:15,label:1,build:()=>smallTelescope({id:'EULER',R:5.2,wallH:5,apert:1.2,instrName:'CORALIE / EulerCam',instrNote:'CORALIE R=50.000; EulerCam fotometría (2010)',detT:-100}),
  real:[['Operado por el Observatorio de Ginebra; primera luz el 12-abr-1998','euler'],['CORALIE: espectrógrafo echelle R=50.000; EulerCam instalada en 2010','euler'],['Primer planeta: Gliese 86 b (anunciado en 1998)','euler']]},
 {id:'DAN154',name:'Telescopio Danés 1,54 m',cat:'hosted',x:-36,z:144,r:9,start:1979,yv:1,st:'op',scope:true,wl:15,label:1,build:()=>smallTelescope({id:'DAN154',R:6,wallH:5.5,apert:1.54,instrName:'Cámara CCD',instrNote:'Instrumentación actual por confirmar',detT:-110}),
  real:[['En uso en La Silla desde 1979; construido por Grubb-Parsons','national'],['Montura fuera de eje con óptica Ritchey-Chrétien; restricciones de apuntado','national']]},
 {id:'REM',name:'REM - Rapid Eye Mount (60 cm)',cat:'hosted',x:-128,z:1,r:5,start:2002,yv:1,st:'op',scope:true,wl:14,label:1,build:()=>smallTelescope({id:'REM',R:2.8,wallH:2.6,apert:0.6,instrName:'Cámaras ópticas e infrarrojas',detT:-60}),
  real:[['Primario de 60 cm, montura altacimutal; operaciones desde oct-2002','national'],['Sigue el afterglow de GRB detectados por Swift en bandas H, J y K','national']]},
 {id:'TAROT',name:'TAROT (respuesta rápida a GRB)',cat:'hosted',x:356,z:374,r:5,start:2006,yv:1,st:'op',scope:true,wl:14,label:1,build:()=>smallTelescope({id:'TAROT',R:2.6,wallH:2.4,apert:0.25,instrName:'Cámara CCD',instrNote:'Apertura estimada',detT:-40}),
  real:[['Comenzó a trabajar en La Silla el 15-sep-2006','potw'],['Telescopio robótico de movimiento muy rápido (aprox. 1 s) para alertas de GRB','national']],note:'Apertura de 25 cm es una estimación del modelo.'},
 {id:'TRAPPIST',name:'TRAPPIST-Sur (60 cm)',cat:'hosted',x:-211,z:-122,r:5,start:2010,yv:1,st:'op',scope:true,wl:14,label:1,build:()=>smallTelescope({id:'TRAPPIST',R:2.9,wallH:2.8,apert:0.6,instrName:'Cámara CCD 2K x 2K',instrNote:'Escala 0,65″/px; campo 22\'',detT:-70}),
  real:[['Telescopio robótico de 60 cm; primera luz en junio de 2010','trappist'],['Se opera desde una sala de control en Lieja (Bélgica), a 12.000 km','trappist2'],['CCD 2K x 2K con escala 0,65″/px (campo 22\' x 22\')','trappist2']]},
 {id:'EXTRA',name:'ExTrA (3 x 60 cm)',cat:'hosted',x:-78,z:65,r:14,start:2018,yv:0,st:'op',scope:true,wl:14,label:1,build:()=>triple('EXTRA','ExTrA','ex'),
  real:[['Proyecto nacional francés con tres telescopios de 60 cm, a 2.375 m de altitud','extra'],['Busca planetas terrestres alrededor de enanas rojas con un espectrógrafo infrarrojo común','extra']],note:'Año de inicio aproximado (por confirmar).'},
 {id:'BLACKGEM',name:'BlackGEM (3 x 0,65 m)',cat:'hosted',x:-80,z:110,r:18,start:2019,yv:1,st:'op',scope:true,wl:14,label:1,build:()=>triple('BGEM','BlackGEM','bg'),
  real:[['Fase I: tres telescopios ópticos de campo amplio de 0,65 m','blackgem'],['Instalado en La Silla desde octubre de 2019; ciencia desde el 1-abr-2023 por cinco años','blackgem'],['Objetivo: contrapartes ópticas de ondas gravitacionales','blackgem']]},
 {id:'SCHMIDT',name:'Telescopio Schmidt ESO 1 m',cat:'hosted',x:108,z:218,r:7,start:1969,yv:0,st:'tbc',scope:false,label:0,build:()=>smallTelescope({id:'SCHMIDT',R:4.2,wallH:3.8,apert:1.0,color:'#d9dde1',instrName:'Cámara QUEST',detT:-80}),
  real:[['Figura en la lista de telescopios de La Silla; ESO lo menciona usado para el proyecto QUEST','national']],note:'Estado actual por confirmar.'},
 {id:'BOCHUM',name:'Telescopio Bochum 0,61 m',cat:'hosted',x:-154,z:-33,r:5,start:1969,yv:0,st:'tbc',scope:false,label:0,build:()=>smallTelescope({id:'BOCHUM',R:3,wallH:2.8,apert:0.61,instrName:'Cámara CCD',detT:-70}),
  real:[['Aparece en el plano general del sitio','map']],note:'Estado actual por confirmar (otras listas lo incluyen entre los dados de baja).'},
 {id:'MASCARA',name:'MASCARA (cámaras de todo el cielo)',cat:'hosted',x:-62,z:91,r:4,start:2014,yv:0,st:'tbc',scope:false,label:0,build:()=>{const g=new THREE.Group();g.add(box(2.6,2.2,2.6,MAT('#e5e8ec',{m:0.2}),0,1.1,0));g.add(box(1.6,0.9,1.6,MAT(C.dark),0,2.7,0));g.userData.parts=[];return g},
  real:[['Aparece en el plano general del sitio como "Multi-site All-Sky Camera"','map']],note:'Año de inicio aproximado (por confirmar).'},
 // ---- históricos / dados de baja
 {id:'SEST',name:'SEST 15 m (histórico)',cat:'historic',x:347,z:699,r:14,start:1987,yv:1,st:'dec',scope:false,label:1,build:()=>buildSEST(),
  real:[['Telescopio submilimétrico sueco-ESO de 15 m, instalado en 1987','wiki'],['Figura entre los telescopios dados de baja','decom']]},
 {id:'CAT',name:'CAT 1,4 m - Coudé Auxiliary (histórico)',cat:'historic',x:409,z:484,r:8,start:1969,yv:0,st:'dec',scope:false,label:0,build:()=>smallTelescope({id:'CAT',R:5,wallH:25.2,apert:1.4,color:'#d5d9dd',domeOpt:{drumColor:'#cbd0d5',ribs:true,gallery:true},instrName:'Espectrógrafo CES (histórico)',detT:-80}),
  real:[['Dado de baja; acompañaba al telescopio de 3,6 m','decom']],note:'Año de inicio por confirmar.'},
 {id:'DUTCH09',name:'Telescopio holandés 0,9 m (histórico)',cat:'historic',x:170,z:232,r:6,start:1969,yv:0,st:'dec',scope:false,label:0,build:()=>smallTelescope({id:'DUTCH09',R:3.4,wallH:3,apert:0.9,color:'#cfd3d8',instrName:'Fotómetro/CCD',detT:-60}),
  real:[['Telescopio nacional dado de baja; aún figura en el plano del sitio','decom']],note:'Año de inicio por confirmar.'},
 {id:'ESO05',name:'ESO 0,5 m (histórico)',cat:'historic',x:-216,z:-93,r:4,start:1969,yv:0,st:'dec',scope:false,label:0,build:()=>smallTelescope({id:'ESO05',R:2.4,wallH:2.2,apert:0.5,color:'#cfd3d8',instrName:'Fotómetro',detT:-30}),
  real:[['Dado de baja','decom']],note:'Año de inicio por confirmar.'},
 {id:'DAN05',name:'Danés 0,5 m (histórico)',cat:'historic',x:-198,z:-171,r:4,start:1969,yv:0,st:'dec',scope:false,label:0,build:()=>smallTelescope({id:'DAN05',R:2.4,wallH:2.2,apert:0.5,color:'#cfd3d8',instrName:'Fotómetro',detT:-30}),
  real:[['Telescopio nacional dado de baja','decom']],note:'Año de inicio por confirmar.'},
 {id:'ESO152',name:'ESO 1,52 m (histórico)',cat:'historic',x:62,z:206,r:8,start:1969,yv:0,st:'dec',scope:false,label:0,build:()=>smallTelescope({id:'ESO152',R:5,wallH:4.6,apert:1.52,color:'#cfd3d8',instrName:'Espectrógrafos B&C / FEROS (histórico)',detT:-100}),
  real:[['El telescopio de 1,5 m cerró en 2002','wiki'],['FEROS operó allí antes de pasar al 2,2 m','instr']],note:'Año de inicio por confirmar.'},
 // ---- monitoreo
 {id:'DIMM',name:'Torre DIMM + cámara all-sky + SQM',cat:'monitor',x:113,z:193,r:6,start:1988,yv:0,st:'op',scope:false,label:1,build:()=>{const g=new THREE.Group();g.userData.parts=[];const t=cyl(0.5,0.9,10,MAT('#9aa3ac',{m:0.5}),0,5,0,12);g.add(t);const c=cyl(1.4,1.4,1.4,MAT(C.white,{m:0.2}),0,10.6,0,16);g.add(c);const d=sph(0.6,MAT('#223',{m:0.3}),0,11.5,0);g.add(d);
   Part(g,'DIMM-STR-01','Torre','BLD',t,[0,0,0],{});return g},
  real:[['El sitio opera un monitor de cielo completo sobre la torre DIMM y un medidor SQM','instr'],['El seeing se mide con DIMM; series desde 1988','seeing']],sensors:['SITE-SEEING','SITE-SQM']},
 {id:'METEO',name:'Mástil meteorológico',cat:'monitor',x:206,z:258,r:3,start:1969,yv:0,st:'tbc',scope:false,label:0,build:()=>{const g=new THREE.Group();g.userData.parts=[];g.add(cyl(0.12,0.12,12,MAT('#bbb',{m:0.6}),0,6,0,8));g.add(box(2,0.1,0.1,MAT('#bbb'),0,12,0));g.add(sph(0.35,MAT(C.red),1,12.2,0));return g},
  real:[['La Silla publica un Meteo Monitor y datos de viento/temperatura','seeing']],note:'Ubicación esquemática (no georreferenciada).',sensors:['SITE-WIND','SITE-TEMP','SITE-RH']},
 // ---- soporte
 {id:'NOB',name:'Nuevo edificio de operaciones (NOB)',cat:'support',x:-270,z:-278,r:14,start:1980,yv:0,st:'op',scope:false,label:1,build:()=>building(28,18,9,'#cfc7b6','#6c675c',1),real:[['Figura como "New Operations Building" en el plano del sitio','map']],note:'Año de inicio y dimensiones son estimaciones del modelo.'},
 {id:'ISG',name:'Grupo de infraestructura y soporte (ISG)',cat:'support',x:-227,z:-231,r:11,start:1980,yv:0,st:'op',scope:false,label:0,build:()=>building(22,13,6,'#c9c2b0','#6c675c',0),real:[['Figura en el plano general del sitio','map']],note:'Dimensiones estimadas.'},
 {id:'WORK',name:'Talleres técnicos y de vehículos',cat:'support',x:-435,z:-633,r:14,start:1969,yv:0,st:'op',scope:false,label:0,build:()=>building(30,14,6.5,'#b7b0a0','#555',0),real:[['Talleres mencionados desde la inauguración de 1969','wiki'],['Figuran como "Technical & Car Workshops" en el plano','map']],note:'Dimensiones estimadas.'},
 {id:'WARE',name:'Bodega',cat:'support',x:-486,z:-682,r:10,start:1969,yv:0,st:'op',scope:false,label:0,build:()=>building(24,12,5.5,'#b9b3a4','#5a5a5a',0),real:[['Figura en el plano general del sitio','map']],note:'Dimensiones estimadas.'},
 {id:'HEAT',name:'Planta de calefacción',cat:'support',x:-350,z:-505,r:8,start:1969,yv:0,st:'op',scope:false,label:0,build:()=>{const g=building(12,9,5,'#bdb6a6','#555',0);const ch=cyl(0.6,0.8,12,MAT('#8b6f5a'),3,8,0,10);g.add(ch);return g},real:[['Figura en el plano general del sitio','map']],note:'Dimensiones estimadas.'},
 {id:'CRYO',name:'Planta criogénica',cat:'support',x:-283,z:-577,r:8,start:1990,yv:0,st:'op',scope:false,label:0,build:()=>{const g=building(11,8,4.5,'#d0d4d8','#666',0);g.add(cyl(1.4,1.4,6,MAT('#e8ecef',{m:0.3}),6.5,3,2,16));g.add(cyl(1.0,1.0,5,MAT('#e8ecef',{m:0.3}),6.5,2.5,-2.5,16));return g},real:[['Figura en el plano general del sitio','map']],note:'Año de inicio y dimensiones estimados.'},
 {id:'WATER',name:'Estanques de agua y subestación 3',cat:'support',x:250,z:319,r:12,start:1969,yv:0,st:'op',scope:false,label:1,build:()=>{const g=new THREE.Group();g.userData.parts=[];for(let i=0;i<3;i++)g.add(cyl(4,4,6,MAT('#b9c2c9',{m:0.4}),i*9-9,3,0,28));g.add(box(8,3.5,6,MAT('#9aa3a8'),0,1.75,12));return g},real:[['Figuran como "Water Tanks & Substation 3" en el plano','map']],note:'Dimensiones estimadas.'},
 {id:'VERTEX',name:'Antena Vertex',cat:'support',x:-194,z:-308,r:6,start:1990,yv:0,st:'tbc',scope:false,label:0,build:()=>{const g=new THREE.Group();g.userData.parts=[];g.add(cyl(0.6,1.0,4,MAT('#999'),0,2,0,10));const pts=[];for(let i=0;i<=12;i++){const r=i/12*3.6;pts.push(new THREE.Vector2(r,r*r/9))}const d=mesh(new THREE.LatheGeometry(pts,28),MAT('#e2e6ea',{side:THREE.DoubleSide,m:0.3}),0,5.2,0);d.rotation.x=-0.9;g.add(d);return g},real:[['Figura como "Vertex antenna" en el plano','map']],note:'Función y año por confirmar.'},
 {id:'FIRE',name:'Estación de bomberos y policlínico',cat:'support',x:-366,z:-548,r:8,start:1990,yv:0,st:'op',scope:false,label:0,build:()=>building(14,9,5,'#c06a4f','#555',0),real:[['Figuran "Fire Truck Station" y "First aid station" en el plano','map']],note:'Dimensiones estimadas.'},
 {id:'VISIT',name:'Centro de visitantes',cat:'support',x:316,z:381,r:10,start:1990,yv:0,st:'op',scope:false,label:0,build:()=>building(20,12,5,'#d4cfc0','#704b3a',0),real:[['Visitas solo con cita previa','travel'],['Figura en el plano del sitio','map']],note:'Año y dimensiones estimadas.'},
 // ---- alojamiento
 {id:'HOTEL',name:'Hotel',cat:'lodging',x:-98,z:-242,r:16,start:1969,yv:1,st:'op',scope:false,label:1,build:()=>building(36,14,9,'#dcd5c4','#7a5a45',1),real:[['Hoteles, dormitorios y talleres formaban la base permanente en 1969','wiki'],['Figura en el plano del sitio','map']],note:'Dimensiones estimadas.'},
 {id:'DORMS',name:'Dormitorios D1-D8',cat:'lodging',x:-124,z:-227,r:30,start:1969,yv:1,st:'op',scope:false,label:1,build:()=>{const g=new THREE.Group();g.userData.parts=[];for(let i=0;i<8;i++){const b=building(18,9,4.5,'#d6cfbe','#7a5a45',1);b.position.set((i%4)*24-36,0,Math.floor(i/4)*20-10);g.add(b)}return g},real:[['Ocho dormitorios (D1-D8) en el plano del sitio','map']],note:'Disposición y dimensiones estimadas.'},
 {id:'CLUB',name:'Club y gimnasio',cat:'lodging',x:-319,z:-431,r:12,start:1980,yv:0,st:'op',scope:false,label:0,build:()=>building(24,14,6,'#d3ccba','#6c4f3c',1),real:[['Figuran "Clubhouse" y "Gymnasium" en el plano; la ceremonia de inauguración de la planta solar se realizó en el gimnasio','map']],note:'Año y dimensiones estimadas.'},
 // ---- energía
 {id:'SOLAR',name:'Planta fotovoltaica La Silla (1,7 MW)',cat:'energy',x:-618,z:-185,r:95,start:2016,yv:1,st:'op',scope:false,label:1,build:()=>buildSolar(),
  real:[['Potencia total de 1,7 MW y producción anual aprox. de 4,75 GWh','solar'],['Cubre más de la mitad del consumo anual del observatorio','solar'],['En servicio: anuncio del 23-sep-2016 (acuerdo firmado en 2014)','solar'],['Combina módulos convencionales, bifaciales e inteligentes (+5-10 % de generación)','solar']],note:'Ubicación esquemática.'}
];

/* ----- Constructores auxiliares ----- */
function building(w,d,h,col,roofCol,windows){
  const g=new THREE.Group();g.userData.parts=[];
  const b=box(w,h,d,MAT(col,{r:0.85}),0,h/2,0);g.add(b);
  const r=box(w+0.8,0.5,d+0.8,MAT(roofCol,{r:0.8}),0,h+0.25,0);g.add(r);
  if(windows){const em=MAT('#2a2f35',{r:0.4,em:'#ffd98a',ei:0});NIGHT_MATS.push(em);
    const n=Math.max(2,Math.floor(w/4));
    for(let i=0;i<n;i++){const x=-w/2+(i+0.5)*(w/n);g.add(box(1.5,1.1,0.1,em,x,h*0.55,d/2+0.05,false));g.add(box(1.5,1.1,0.1,em,x,h*0.55,-d/2-0.05,false))}}
  return g;
}
let SOLAR_PANELS=null;
function buildSolar(){
  const g=new THREE.Group();g.userData.parts=[];
  const rows=8,cols=42;const geo=new THREE.BoxGeometry(2.1,0.06,1.1);
  const mat=new THREE.MeshStandardMaterial({color:'#2a5391',roughness:0.3,metalness:0.7,emissive:new THREE.Color('#58a6ff'),emissiveIntensity:0});
  const im=new THREE.InstancedMesh(geo,mat,rows*cols);im.castShadow=true;im.receiveShadow=true;
  const dm=new THREE.Object3D();let k=0;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){dm.position.set(-45+c*2.3,1.2,-36+r*10.2);dm.rotation.set(-0.3,0,0);dm.updateMatrix();im.setMatrixAt(k++,dm.matrix)}
  g.add(im);
  const inv=building(9,5,3,'#d7dbde','#666',0);inv.position.set(52,0,-30);g.add(inv);
  SOLAR_PANELS=mat;return g;
}
