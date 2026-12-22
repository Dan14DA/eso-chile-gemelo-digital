'use strict';
/* ===== Modelos 3D procedurales ===== */
const NIGHT_MATS=[];   // materiales con emisión nocturna
const ALL_ASSETS=[];   // registro de activos
function MAT(c,o){o=o||{};const m=new THREE.MeshStandardMaterial({color:c,roughness:o.r!==undefined?o.r:0.7,metalness:o.m!==undefined?o.m:0.1,side:o.side||THREE.FrontSide});
  if(o.op!==undefined&&o.op<1){m.transparent=true;m.opacity=o.op;m.userData.op0=o.op}
  if(o.em){m.emissive=new THREE.Color(o.em);m.emissiveIntensity=o.ei||0}
  m.userData.baseColor=c;return m}
function mesh(geo,mat,x,y,z,cast){const m=new THREE.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);if(cast!==false){m.castShadow=true;m.receiveShadow=true}return m}
const box=(w,h,d,mat,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
const cyl=(rt,rb,h,mat,x,y,z,seg,open)=>mesh(new THREE.CylinderGeometry(rt,rb,h,seg||32,1,!!open),mat,x,y,z);
const sph=(r,mat,x,y,z)=>mesh(new THREE.SphereGeometry(r,24,16),mat,x,y,z);

const C={white:'#e9ecef',silver:'#c5ccd3',dark:'#2b3138',steel:'#8b949e',glass:'#8fb3c9',orange:'#c8742c',blue:'#3b6ea5',red:'#b4473d',concrete:'#9a9488',sand:'#b79b78',yellow:'#e0b84a',green:'#4f7f55',alum:'#aeb6bf',copper:'#b87333',violet:'#7a5cc2'};

/* ----- Partes (despiece) ----- */
function Part(g,id,name,sys,obj,ex,props,sensors){
  const p={id,name,sys,obj,base:obj.position.clone(),ex:new THREE.Vector3().fromArray(ex||[0,0,0]),props:props||{},sensors:sensors||[],asset:g.userData.asset};
  obj.traverse(o=>{o.userData.part=p});
  (g.userData.parts=g.userData.parts||[]).push(p);return p}
function setExplode(g,e){(g.userData.parts||[]).forEach(p=>{p.obj.position.copy(p.base).addScaledVector(p.ex,e)})}
const SYSCOL={ENC:'#8fa3b8',MNT:'#d09a4a',OPT:'#6fb3d9',INS:'#b57bd1',CAL:'#d9c96f',CTL:'#7bd19a',FIB:'#d97b7b',BLD:'#9aa0a6',UTL:'#6fd9c9'};

/* ----- Domo con rendija ----- */
function makeDome(R,wallH,opt){
  opt=opt||{};const slit=opt.slit||0.55;
  const g=new THREE.Group();
  const mw=MAT(opt.drumColor||opt.color||C.white,{r:opt.drumColor?0.38:0.5,m:opt.drumM!==undefined?opt.drumM:(opt.drumColor?0.45:0.2),op:1});
  const wall=opt.boxBase?box(R*1.86,wallH,R*1.86,mw,0,wallH/2,0):cyl(R,R,wallH,mw,0,wallH/2,0,48);g.add(wall);
  const extra=[];
  if(opt.boxBase){const lm=MAT('#8f979e',{r:0.5,m:0.5,op:1});extra.push(lm);g.add(box(R*1.96,0.35,R*1.96,lm,0,wallH+0.12,0));
    const cm=MAT('#a7aeb5',{r:0.5,m:0.5,op:1});extra.push(cm);for(let i=0;i<14;i++){const x=-R*0.88+i*(R*1.76/13);g.add(box(0.14,wallH-0.5,0.06,cm,x,wallH/2,R*0.93+0.02));g.add(box(0.14,wallH-0.5,0.06,cm,x,wallH/2,-R*0.93-0.02))}}
  if(opt.ribs){const rm=MAT(opt.ribColor||'#9aa2a9',{r:0.5,m:0.4,op:1});extra.push(rm);const N=Math.max(18,Math.round(R*3.6)),rh=wallH-2.4;for(let i=0;i<N;i++){const a=i/N*Math.PI*2;const b=box(0.45,rh,0.28,rm,Math.sin(a)*(R+0.1),1.3+rh/2,Math.cos(a)*(R+0.1));b.rotation.y=a;g.add(b)}
    const bm=MAT('#7e868d',{r:0.6,m:0.3,op:1});extra.push(bm);g.add(cyl(R+0.5,R+0.5,1.3,bm,0,0.65,0,48))}
  if(opt.gallery){const gm=MAT('#8b939a',{r:0.55,m:0.4,op:1});extra.push(gm);g.add(cyl(R+0.35,R+0.35,1.5,gm,0,wallH-0.75,0,48));const pl=cyl(R+1.5,R+1.5,0.28,gm,0,wallH-1.5,0,48);g.add(pl);
    const tr=new THREE.Mesh(new THREE.TorusGeometry(R+1.45,0.09,6,64),gm);tr.rotation.x=Math.PI/2;tr.position.y=wallH-0.35;g.add(tr);
    for(let i=0;i<32;i++){const a=i/32*Math.PI*2;g.add(box(0.1,1.15,0.1,gm,Math.sin(a)*(R+1.45),wallH-0.9,Math.cos(a)*(R+1.45)))}}
  const dg=new THREE.Group();dg.position.y=wallH;g.add(dg);
  const mdome=MAT(opt.color||C.white,{r:0.45,m:0.3,side:THREE.DoubleSide});
  if(opt.gores){const gm=MAT('#8a929a',{r:0.45,m:0.6,op:1});extra.push(gm);const N=26;for(let i=0;i<N;i++){const a=i/N*Math.PI*2;const mid=((a+Math.PI*2)%(Math.PI*2));if(Math.abs(mid-Math.PI)<slit/2+0.14)continue;
    const t=new THREE.Mesh(new THREE.TorusGeometry(R+0.04,0.06,4,28,Math.PI/2),gm);t.rotation.y=-a;t.rotation.z=0;dg.add(t)}}
  if(opt.gores){const fm2=MAT('#767e86',{r:0.45,m:0.6,op:1});extra.push(fm2);for(const sgn of[-1,1]){const t=new THREE.Mesh(new THREE.TorusGeometry(R+0.1,0.24,6,32,Math.PI/2),fm2);t.rotation.y=-(Math.PI+sgn*slit/2);dg.add(t)}}
  const sg=new THREE.SphereGeometry(R,56,28,slit/2,Math.PI*2-slit,0,Math.PI/2);
  const dome=mesh(sg,mdome,0,0,0);dg.add(dome);
  const msh=MAT(opt.color||C.white,{r:0.45,m:0.3,side:THREE.DoubleSide,op:1});
  const sh=mesh(new THREE.SphereGeometry(R*1.003,40,20,-slit/2,slit,0,Math.PI/2),msh,0,0,0);dg.add(sh);
  return {g,wall,dg,dome,shutter:sh,R,wallH,mats:[mw,mdome,msh].concat(extra)};
}

/* ----- Telescopio pequeño genérico con despiece ----- */
function smallTelescope(spec){
  // spec:{id,name,R,wallH,apert,instr,instrName,color,boxType}
  const g=new THREE.Group();const R=spec.R;const wallH=spec.wallH||R*0.9;
  const dm=makeDome(R,wallH,Object.assign({color:spec.color||C.white,slit:spec.slit||0.7},spec.domeOpt||{}));
  g.add(dm.g);
  const mt=g.userData; mt.kind='dome';mt.dome=dm;
  const scope=new THREE.Group();scope.position.y=0.6;g.add(scope);
  const pier=cyl(R*0.13,R*0.18,wallH*0.75,MAT(C.steel,{m:0.6}),0,wallH*0.375,0,16);scope.add(pier);
  const fork=new THREE.Group();fork.position.y=wallH*0.78;scope.add(fork);
  const armL=box(R*0.06,R*0.45,R*0.06,MAT(C.dark,{m:0.5}),-R*0.2,R*0.1,0),armR=armL.clone();armR.position.x=R*0.2;
  fork.add(armL);fork.add(armR);
  const tube=new THREE.Group();tube.position.y=R*0.25;fork.add(tube);
  const tl=R*0.7,tr=Math.max(spec.apert*0.5*1.15,R*0.1);
  const tb=cyl(tr,tr,tl,MAT(C.silver,{m:0.7,r:0.35,side:THREE.DoubleSide}),0,tl/2,0,20,true);tube.add(tb);
  const m1=cyl(spec.apert/2,spec.apert/2,R*0.03,MAT('#9fb9c8',{m:0.9,r:0.15}),0,R*0.02,0,28);tube.add(m1);
  const m2=cyl(spec.apert*0.15,spec.apert*0.15,R*0.02,MAT('#9fb9c8',{m:0.9,r:0.15}),0,tl,0,16);tube.add(m2);
  const ins=box(R*0.25,R*0.2,R*0.25,MAT(C.violet,{m:0.4}),0,-R*0.12,0);tube.add(ins);
  mt.scope=scope;mt.fork=fork;mt.tube=tube;
  Part(g,spec.id+'-ENC-01','Recinto / domo','ENC',dm.g,[0,R*0.9,0],{notes:'Cúpula con rendija',estimated:true},[{tag:spec.id+'-ZT-001',name:'Apertura de rendija',unit:'%',min:0,max:100,nominal:0,live:'dome'}]);
  Part(g,spec.id+'-MNT-01','Pilar y montura',  'MNT',pier,[0,-R*0.2,0],{estimated:true});
  Part(g,spec.id+'-MNT-02','Horquilla','MNT',fork,[0,R*0.05,0],{estimated:true});
  Part(g,spec.id+'-OPT-01','Tubo óptico','OPT',tb,[0,R*0.5,0],{notes:'Apertura '+(spec.apert*1000).toFixed(0)+' mm'},[]);
  Part(g,spec.id+'-OPT-02','Espejo primario','OPT',m1,[0,R*0.15,0],{notes:'Apertura '+(spec.apert*1000).toFixed(0)+' mm'},[{tag:spec.id+'-TT-001',name:'Temperatura espejo primario',unit:'°C',min:-5,max:25,nominal:9}]);
  Part(g,spec.id+'-OPT-03','Espejo secundario','OPT',m2,[0,R*0.9,0],{estimated:true});
  Part(g,spec.id+'-INS-01',spec.instrName||'Instrumento / cámara','INS',ins,[0,-R*0.4,0],{notes:spec.instrNote||''},[{tag:spec.id+'-TT-002',name:'Temperatura del detector',unit:'°C',min:-120,max:20,nominal:spec.detT!==undefined?spec.detT:-100}]);
  return g;
}

/* ----- NTT ----- */
function buildNTT(){
  const g=new THREE.Group();const u=g.userData;u.kind='ntt';
  // recinto rotatorio (aprox. 17 m): bloques laterales + dos torres altas que enmarcan la rendija (según fotos)
  const encG=new THREE.Group();g.add(encG);
  const rib=document.createElement('canvas');rib.width=64;rib.height=8;{const c=rib.getContext('2d');c.fillStyle='#d9dde1';c.fillRect(0,0,64,8);for(let k=0;k<4;k++){c.fillStyle='#aab1b8';c.fillRect(k*16+1,0,3,8);c.fillStyle='#f1f3f5';c.fillRect(k*16+4,0,2,8)}}
  const rt=new THREE.CanvasTexture(rib);rt.wrapS=rt.wrapT=THREE.RepeatWrapping;rt.repeat.set(7,1);if(rt.colorSpace!==undefined&&THREE.SRGBColorSpace)rt.colorSpace=THREE.SRGBColorSpace;
  const mE=MAT('#e4e8ec',{r:0.5,m:0.45,op:1});mE.map=rt;mE.side=THREE.DoubleSide;
  const mR=MAT('#c9ced4',{r:0.5,m:0.3,op:1});
  const HB=18,HW=8.5,SL=3.4,TOW=8;
  const bl=box(HW-SL,HB,2*HW,mE,-(HW+SL)/2,HB/2,0),br=box(HW-SL,HB,2*HW,mE,(HW+SL)/2,HB/2,0);encG.add(bl);encG.add(br);
  const tl=box(4.2,TOW,2*HW-3,mE,-5.5,HB+TOW/2,0),tr2=box(4.2,TOW,2*HW-3,mE,5.5,HB+TOW/2,0);encG.add(tl);encG.add(tr2);
  const bk=box(2*SL,HB,0.5,mE,0,HB/2,-HW+0.25);encG.add(bk);
  const roofL=box(HW-SL+0.4,0.35,2*HW+0.4,mR,-(HW+SL)/2,HB+0.15,0),roofR=box(HW-SL+0.4,0.35,2*HW+0.4,mR,(HW+SL)/2,HB+0.15,0);encG.add(roofL);encG.add(roofR);
  const flr=box(2*SL,0.3,2*HW-0.4,MAT(C.concrete,{r:0.9}),0,0.2,0);encG.add(flr);
  const flaps=new THREE.Group();encG.add(flaps);const fm=MAT('#9aa3ad',{r:0.4,m:0.5,op:1});
  const flapList=[];
  for(const sx of[-1,1])for(const zz of[-5,0,5]){const fg=new THREE.Group();fg.position.set(sx*(HW+0.1),5.5,zz);fg.rotation.y=sx*Math.PI/2;
    const f=box(3.4,3.0,0.18,fm,0,0,0.1);fg.add(f);fg.userData.hinge=true;flaps.add(fg);flapList.push(fg)}
  // pared plegable (apertura de la rendija)
  const slitW=box(2*SL,18,0.4,MAT('#cfd4da',{r:0.5,m:0.25,op:1}),0,9,HW-0.2);slitW.material.map=rt;encG.add(slitW);u.door=slitW;
  u.enc=encG;u.flaps=flapList;u.encMats=[mE,mR,fm,slitW.material,flr.material];
  const base=cyl(12.2,12.6,1.4,MAT(C.concrete,{r:0.9}),0,0.7,0,40);g.add(base);
  Part(g,'NTT-BLD-01','Cimentación y base','BLD',base,[0,-3,0],{estimated:true});
  Part(g,'NTT-ENC-01','Recinto rotatorio (bloques y torres de rendija)','ENC',encG,[0,22,0],{notes:'Aprox. 18 m de alto y 17 m de ancho, con dos torres que enmarcan la rendija (según fotos); revestimiento de aluminio acanalado; ventilación por aletas',source:'ntt'},[{tag:'NTT-WT-001',name:'Velocidad de viento en recinto',unit:'m/s',min:0,max:30,nominal:6,site:'SITE-WIND'}]);
  // azimut
  const az=new THREE.Group();az.position.y=1.4;g.add(az);u.az=az;
  const turn=cyl(3.4,3.4,0.9,MAT(C.dark,{m:0.6}),0,0.5,0,32);az.add(turn);
  Part(g,'NTT-MNT-01','Plato de azimut','MNT',turn,[0,-1.5,0],{estimated:true});
  const armM=MAT('#3b4550',{m:0.6,r:0.5});
  const armL=box(1.1,6.8,1.6,armM,-2.9,4.4,0),armR=box(1.1,6.8,1.6,armM,2.9,4.4,0);az.add(armL);az.add(armR);
  Part(g,'NTT-MNT-02','Brazo izquierdo de la horquilla','MNT',armL,[-5,0,0],{estimated:true});
  Part(g,'NTT-MNT-03','Brazo derecho de la horquilla','MNT',armR,[5,0,0],{estimated:true});
  // plataformas Nasmyth con instrumentos
  const pl1=box(2.4,0.35,3.6,MAT(C.steel,{m:0.6}),-4.7,3.2,0),pl2=box(2.4,0.35,3.6,MAT(C.steel,{m:0.6}),4.7,3.2,0);az.add(pl1);az.add(pl2);
  Part(g,'NTT-MNT-04','Plataforma Nasmyth (lado SOXS)','MNT',pl1,[-9,0,0],{notes:'Asignación de foco por confirmar',estimated:true});
  Part(g,'NTT-MNT-05','Plataforma Nasmyth (visitante)','MNT',pl2,[9,0,0],{notes:'Foco visitante: ULTRACAM u otros',estimated:true});
  // SOXS (subconjuntos)
  const sx=new THREE.Group();sx.position.set(-4.7,3.4,0);az.add(sx);
  const cp=box(1.5,1.3,1.5,MAT(C.alum,{m:0.6}),0,0.65,0);const uvv=box(0.9,0.9,2.3,MAT(C.blue,{m:0.4}),-0.2,0.45,2.2);const nir=box(0.9,1.1,2.1,MAT(C.red,{m:0.4}),-0.2,0.55,-2.2);
  const cal=box(0.7,0.7,0.7,MAT(C.yellow,{m:0.3}),0.9,1.65,0);const acq=box(0.5,0.5,0.5,MAT('#444',{m:0.4}),-0.9,1.55,0);
  [cp,uvv,nir,cal,acq].forEach(m=>sx.add(m));
  Part(g,'NTT-INS-01','SOXS - Ruta común (Common Path)','INS',cp,[-7,0,0],{notes:'Interfaz con el foco Nasmyth; 350-2000 nm total',source:'soxsarx'},[{tag:'NTT-SOXS-TT-001',name:'Temperatura de la cámara NIR',unit:'K',min:60,max:300,nominal:150}]);
  Part(g,'NTT-INS-02','SOXS - Brazo UV-VIS','INS',uvv,[-7,0,5],{notes:'Espectrógrafo UV-VIS',source:'soxsarx'},[{tag:'NTT-SOXS-TT-002',name:'Temperatura del detector UV-VIS',unit:'°C',min:-130,max:20,nominal:-110}]);
  Part(g,'NTT-INS-03','SOXS - Brazo NIR','INS',nir,[-7,0,-5],{notes:'Espectrógrafo NIR tipo echelle',source:'soxsarx'},[]);
  Part(g,'NTT-CAL-01','SOXS - Unidad de calibración','CAL',cal,[-7,6,0],{source:'soxsarx'});
  Part(g,'NTT-INS-04','SOXS - Cámara de adquisición','INS',acq,[-8,5,-3],{source:'soxsarx'});
  const uc=box(1.4,1.2,1.6,MAT('#6b4b8a',{m:0.4}),4.7,3.9,0);az.add(uc);
  Part(g,'NTT-INS-05','ULTRACAM (instrumento visitante)','INS',uc,[8,0,0],{notes:'3 canales CCD, hasta 300 Hz, campo 6\'',source:'summary'},[{tag:'NTT-ULC-TT-001',name:'Temperatura CCD',unit:'°C',min:-100,max:20,nominal:-40}]);
  const ef=box(1.1,1.1,1.1,MAT('#555a60',{m:0.3,op:0.55}),4.7,5.2,-1.7);az.add(ef);
  Part(g,'NTT-INS-06','EFOSC2 (retiro previsto)','INS',ef,[8,3,-5],{notes:'Se retirará cuando SOXS opere de forma estable',source:'recent'});
  // tubo (alt)
  const alt=new THREE.Group();alt.position.y=7.4;az.add(alt);u.alt=alt;
  const tm=MAT('#c8d0d8',{m:0.6,r:0.4,side:THREE.DoubleSide,op:1});
  const tubeShell=cyl(2.1,2.1,7.6,tm,0,0,0,32,true);alt.add(tubeShell);u.tubeMat=tm;
  const tr=cyl(0.15,0.15,7.6,MAT(C.dark,{m:0.5}),0,0,0,8);tr.visible=false;
  Part(g,'NTT-OPT-01','Tubo / estructura del telescopio','OPT',tubeShell,[0,0,3],{estimated:true});
  const m1=cyl(1.79,1.79,0.5,MAT('#8aa6b8',{m:0.95,r:0.12}),0,-3.2,0,48);alt.add(m1);
  Part(g,'NTT-OPT-02','Espejo primario M1 (3,58 m, ZeroDur)','OPT',m1,[0,-9,0],{notes:'Vitrocerámica flexible; óptica activa',source:'ntt'},[{tag:'NTT-M1-TT-001',name:'Temperatura espejo M1',unit:'°C',min:-5,max:25,nominal:9},{tag:'NTT-M1-AO-001',name:'Error de frente de onda (óptica activa)',unit:'nm RMS',min:0,max:300,nominal:60}]);
  const cell=cyl(1.95,1.95,0.7,MAT('#4a525b',{m:0.5}),0,-3.9,0,32);alt.add(cell);
  Part(g,'NTT-OPT-03','Celda y actuadores de óptica activa','OPT',cell,[0,-13,0],{notes:'Los actuadores reconfiguran M1 durante la observación guiados por estrella de referencia',source:'ntt'});
  const m2=cyl(0.44,0.44,0.15,MAT('#8aa6b8',{m:0.95,r:0.12}),0,3.5,0,24);alt.add(m2);
  Part(g,'NTT-OPT-04','Espejo secundario M2 (0,875 m)','OPT',m2,[0,9,0],{notes:'Posicionado activamente en tres direcciones',source:'ntt'});
  const spid=new THREE.Group();for(let i=0;i<4;i++){const s=box(4.2,0.06,0.1,MAT(C.dark),0,3.4,0);s.rotation.y=i*Math.PI/4;spid.add(s)}alt.add(spid);
  Part(g,'NTT-OPT-05','Araña de soporte M2','OPT',spid,[0,6,0],{estimated:true});
  const m3=cyl(0.42,0.42,0.1,MAT('#8aa6b8',{m:0.95,r:0.12}),0,-2.2,0,24);m3.scale.z=0.71;m3.rotation.x=Math.PI/4;alt.add(m3);
  Part(g,'NTT-OPT-06','Espejo terciario M3 (0,84 x 0,60 m)','OPT',m3,[0,-6,2],{notes:'Elíptico; dirige el haz a los focos Nasmyth',source:'ntt'});
  const trunn=cyl(0.5,0.5,6.6,MAT(C.steel,{m:0.7}),0,0,0,16);trunn.rotation.z=Math.PI/2;alt.add(trunn);
  Part(g,'NTT-MNT-06','Eje de altura (muñones)','MNT',trunn,[0,0,-5],{estimated:true});
  return g;
}

/* ----- Telescopio de 3,6 m ----- */
function buildT36(){
  const g=new THREE.Group();const u=g.userData;u.kind='t36';
  const R=15.55,WH=25.65; // altura total 41,2 m; diámetro 31,1 m
  const dm=makeDome(R,WH,{slit:0.5,color:'#f5f7f9',drumColor:'#eef0f2',drumM:0.12,ribColor:'#d6dade',ribs:true,gallery:true});g.add(dm.g);u.dome=dm;
  {const bm=MAT('#9aa2a9',{r:0.5,m:0.45});const dk=MAT('#6c747b',{r:0.6,m:0.4});const y0=WH-1.35,x0=-19.75,L=5.7;
   g.add(box(L,0.3,2.0,dk,x0,y0,0));
   [-1,1].forEach(s=>{g.add(box(L,0.12,0.12,bm,x0,y0+1.15,s*1.0));g.add(box(L,0.1,0.1,bm,x0,y0+0.45,s*1.0));
     for(let k=0;k<=4;k++){g.add(box(0.09,1.15,0.09,bm,x0-L/2+k*L/4,y0+0.6,s*1.0))}
     for(let k=0;k<4;k++){const dg=box(L/4*1.12,0.07,0.07,bm,x0-L/2+(k+0.5)*L/4,y0+0.8,s*1.0);dg.rotation.z=(k%2?1:-1)*0.75;g.add(dg)}});
   g.add(box(L,0.35,0.5,dk,x0,y0-0.35,0))}
  const floor=cyl(R-1,R-1,0.8,MAT(C.concrete,{r:0.9}),0,0.4,0,40);g.add(floor);
  Part(g,'T36-BLD-01','Base y sala coudé','BLD',floor,[0,-12,0],{notes:'Aloja el espectrógrafo HARPS',estimated:true});
  Part(g,'T36-ENC-01','Cúpula y muro (31,1 m x 41,2 m)','ENC',dm.g,[0,32,0],{notes:'Se cierra con viento >18 m/s',source:'t36ov'},[{tag:'T36-WT-001',name:'Viento en cúpula',unit:'m/s',min:0,max:30,nominal:7,site:'SITE-WIND'},{tag:'T36-ZT-001',name:'Apertura de rendija',unit:'%',min:0,max:100,nominal:0,live:'dome'}]);
  // montura ecuatorial tipo herradura/horquilla
  const scope=new THREE.Group();g.add(scope);u.scope=scope;const SY=WH-9.6;scope.position.y=SY;
  const bldg=new THREE.Group();g.add(bldg);bldg.add(box(6.5,SY,6.5,MAT(C.concrete,{r:0.9}),0,SY/2,0));
  const ofl=cyl(R-0.7,R-0.7,0.5,MAT('#7d858c',{r:0.8,m:0.2}),0,SY+3.4,0,48);bldg.add(ofl);
  Part(g,'T36-BLD-02','Columna y piso de observación','BLD',bldg,[0,-6,0],{notes:'El telescopio está en lo alto del edificio, bajo la cúpula; alturas estimadas',estimated:true});
  const pier=box(5,4,5,MAT(C.concrete,{r:0.9}),0,5.4,0);scope.add(pier);
  Part(g,'T36-MNT-01','Pilar de hormigón','MNT',pier,[0,-9,0],{estimated:true});
  const mMnt=MAT('#59636e',{m:0.55,r:0.45}),mTr=MAT('#dfe4e8',{m:0.45,r:0.4});
  const yaw=new THREE.Group();yaw.position.y=7.4;scope.add(yaw);u.ha=yaw;
  // herradura (arco en U bajo el tubo) y brazos de la horquilla hasta los muñones
  const hs=new THREE.Mesh(new THREE.TorusGeometry(4.6,0.55,12,40,Math.PI),mMnt);hs.rotation.set(0,Math.PI/2,Math.PI);hs.position.y=4.8;hs.castShadow=true;yaw.add(hs);
  const base2=cyl(3.2,3.6,1.2,mMnt,0,0.6,0,32);yaw.add(base2);
  const arms=new THREE.Group();[-1,1].forEach(s=>{arms.add(box(1.1,4.6,1.3,mMnt,0,2.6,s*3.9));{const tn=cyl(0.8,0.8,1.0,mMnt,0,4.8,s*4.3,16);tn.rotation.x=Math.PI/2;arms.add(tn)}});yaw.add(arms);
  Part(g,'T36-MNT-02','Montura de herradura/horquilla','MNT',hs,[0,5,0],{notes:'Montura de herradura/horquilla (representación simplificada; en el real el eje es polar)',source:'t36p'},[{tag:'T36-HA-001',name:'Ángulo horario',unit:'°',min:-90,max:90,nominal:0,live:'ha'}]);
  Part(g,'T36-MNT-03','Brazos y muñones del eje de declinación','MNT',arms,[0,2,0],{estimated:true});
  const dec=new THREE.Group();dec.position.y=4.8;yaw.add(dec);u.dec=dec;
  const tm=MAT('#d3d8de',{m:0.55,r:0.4,side:THREE.DoubleSide,op:1});u.tubeMat=tm;
  const tube=new THREE.Group();dec.add(tube);
  const ringC=new THREE.Mesh(new THREE.TorusGeometry(2.5,0.35,8,36),tm);ringC.rotation.x=Math.PI/2;tube.add(ringC);
  tube.add(box(5.6,0.9,0.9,tm,0,0,0));
  const ringT=new THREE.Mesh(new THREE.TorusGeometry(2.3,0.22,8,36),tm);ringT.rotation.x=Math.PI/2;ringT.position.y=6.2;tube.add(ringT);
  for(let i=0;i<8;i++){const a0=i/8*Math.PI*2,a1=(i+(i%2?-1:1))/8*Math.PI*2;
    beam(tube,new THREE.Vector3(Math.cos(a0)*2.45,0.2,Math.sin(a0)*2.45),new THREE.Vector3(Math.cos(a1)*2.25,6.1,Math.sin(a1)*2.25),0.1,mTr);
    beam(tube,new THREE.Vector3(Math.cos(a0)*2.45,-0.2,Math.sin(a0)*2.45),new THREE.Vector3(Math.cos(a1)*2.2,-3.3,Math.sin(a1)*2.2),0.12,mTr)}
  Part(g,'T36-OPT-01','Tubo tipo Serrurier (anillo central, superior y barras)','OPT',tube,[0,0,0],{estimated:true});
  const m1=cyl(1.785,1.785,0.55,MAT('#8aa6b8',{m:0.95,r:0.12}),0,-3.3,0,48);dec.add(m1);
  Part(g,'T36-OPT-02','Espejo primario M1 (3,57 m, sílice fundida)','OPT',m1,[0,-9,0],{notes:'Cassegrain; foco F/8',source:'t36'},[{tag:'T36-M1-TT-001',name:'Temperatura espejo M1',unit:'°C',min:-5,max:25,nominal:9}]);
  const cell=cyl(2.3,2.3,0.9,MAT('#4a525b',{m:0.5}),0,-3.95,0,32);dec.add(cell);
  Part(g,'T36-OPT-03','Celda del espejo primario','OPT',cell,[0,-13,0],{estimated:true});
  const m2=cyl(0.6,0.6,0.5,MAT('#8aa6b8',{m:0.95,r:0.12}),0,6.0,0,28);dec.add(m2);
  Part(g,'T36-OPT-04','Espejo secundario (nueva celda 2004)','OPT',m2,[0,10,0],{notes:'Celda nueva en 2004 mejoró la calidad de imagen',source:'t36ov'});
  const spid=new THREE.Group();for(let i=0;i<4;i++){const s=box(4.6,0.07,0.12,MAT(C.dark),0,6.2,0);s.rotation.y=i*Math.PI/4;spid.add(s)}dec.add(spid);
  Part(g,'T36-OPT-05','Araña y cono del secundario','OPT',spid,[0,7,0],{estimated:true});
  const adp=cyl(0.9,0.9,1.4,MAT(C.violet,{m:0.5}),0,-5.1,0,24);dec.add(adp);
  Part(g,'T36-INS-01','Adaptador Cassegrain + NIRPS front-end (óptica adaptativa)','INS',adp,[0,-16,0],{notes:'El front-end de NIRPS está sobre el adaptador de HARPS para operación simultánea',source:'t36ov'},[{tag:'T36-AO-001',name:'Estabilidad de guiado',unit:'mas',min:0,max:200,nominal:25}]);
  // HARPS en sala coudé
  const harps=new THREE.Group();harps.position.set(-8,1.6,4);g.add(harps);
  const hv=cyl(1.1,1.1,3.8,MAT('#cfd5db',{m:0.7,r:0.3}),0,0,0,28);hv.rotation.z=Math.PI/2;harps.add(hv);
  const hin=box(4.4,2.7,2.7,MAT('#e8ecef',{m:0.2,r:0.6,op:0.35}),0,0,0);harps.add(hin);
  Part(g,'T36-HRP-01','HARPS - Recinto termoestable','INS',hin,[-12,0,0],{estimated:true,notes:'Aislamiento térmico'},[{tag:'T36-HARPS-TT-001',name:'Temperatura de la cámara termal',unit:'°C',min:14.9,max:15.1,nominal:15.0,dec:3}]);
  Part(g,'T36-HRP-02','HARPS - Vaso de vacío (espectrógrafo echelle)','INS',hv,[-12,3,0],{notes:'378-691 nm, R aprox. 120.000, precisión cercana a 1 m/s',source:'harpsw'},[{tag:'T36-HARPS-PT-001',name:'Presión del vacío',unit:'mbar',min:0.0005,max:0.02,nominal:0.002,dec:4},{tag:'T36-HARPS-RV-001',name:'Deriva instrumental (vel. radial)',unit:'m/s',min:-1,max:1,nominal:0.0,dec:2}]);
  const nir=new THREE.Group();nir.position.set(8.5,1.4,5);g.add(nir);
  const nc=cyl(0.9,0.9,2.6,MAT('#d8dde2',{m:0.7,r:0.3}),0,0,0,24);nir.add(nc);
  Part(g,'T36-NRP-01','NIRPS - Criostato (espectrógrafo NIR)','INS',nir,[12,3,0],{notes:'971-1854 nm, R aprox. 84.000; fibra desde Cassegrain',source:'summary'},[{tag:'T36-NIRPS-TT-001',name:'Temperatura del bench criogénico',unit:'K',min:70,max:90,nominal:80,dec:1}]);
  const lfc=box(1.5,1.2,1.8,MAT(C.yellow,{m:0.3}),0,1.1,-5);harps.add(lfc);lfc.position.set(2,0.6,-6);
  Part(g,'T36-CAL-01','Peine de frecuencia láser (LFC)','CAL',lfc,[0,4,-8],{notes:'LFC disponible para NIRPS y HARPS azul (420-689 nm) tras la actualización de sep-2025; estado puede variar',source:'recent'});
  // fibras
  const cv=new THREE.CatmullRomCurve3([new THREE.Vector3(0,9,0),new THREE.Vector3(-3,4,2),new THREE.Vector3(-6,1.4,3.5),new THREE.Vector3(-8,1.6,4)]);
  const fib=mesh(new THREE.TubeGeometry(cv,24,0.07,6,false),MAT(C.red,{r:0.5}),0,0,0,false);g.add(fib);
  Part(g,'T36-FIB-01','Enlace de fibra óptica Cassegrain - HARPS','FIB',fib,[0,0,-4],{estimated:true});
  return g;
}

/* ----- ESO 2,2 m (domo plateado) ----- */
function build22(){const g=smallTelescope({id:'MPG22',R:7.2,wallH:7,apert:2.2,color:'#c3cad0',instrName:'Wide Field Imager / FEROS',instrNote:'WFI de 67 Mpx; FEROS (según fuentes ESO)',detT:-100,slit:1.25,domeOpt:{drumColor:'#b4bbc2',boxBase:true,gores:true}});
  /* anexo y rampa de acceso (según fotos) */
  const am=MAT('#d9dde1',{r:0.6,m:0.2});const an=box(5.2,3.2,4.2,am,9.6,1.6,3.2);g.add(an);const rp=box(4.2,0.25,8,MAT('#9b9488',{r:0.9}),9.6,0.25,-3.2);rp.rotation.x=0;g.add(rp);
  g.add(box(1.6,0.9,1.4,MAT('#c9ced3',{r:0.6}),12.6,0.45,0));
  g.add(box(4.6,7.6,3.4,MAT('#c9ced3',{r:0.55,m:0.35}),3.2,3.8,8.6));return g}

/* ----- Telescopios de tres unidades (BlackGEM, ExTrA) ----- */
function triple(id,name,kind){
  const g=new THREE.Group();g.userData.kind='triple';g.userData.minis=[];
  const sp=kind==='bg'?9:7;
  for(let i=-1;i<=1;i++){
    const m=new THREE.Group();m.position.x=i*sp;
    if(kind==='bg'){ // casetas de techo corredizo con telescopio de 0,65 m
      const bx=box(4.2,2.6,4.2,MAT('#e7eaee',{m:0.2}),0,1.3,0);const roof=box(4.4,0.2,4.4,MAT('#d3d8dd'),0,2.7,0);
      const sc=new THREE.Group();sc.position.y=1.0;
      const tb=cyl(0.5,0.5,1.5,MAT(C.silver,{m:0.7,side:THREE.DoubleSide}),0,0.9,0,16,true);sc.add(tb);
      const fk=box(1.3,0.9,0.12,MAT(C.dark),0,0.2,0);sc.add(fk);
      m.add(bx);m.add(roof);m.add(sc);m.userData={roof,sc,tb,encM:[bx.material,roof.material]};
    }else{
      const dm=makeDome(2.2,1.9,{slit:0.9});m.add(dm.g);const tb=cyl(0.3,0.3,1.2,MAT(C.silver,{m:0.7,side:THREE.DoubleSide}),0,0.9,0,14,true);m.add(tb);m.userData={dm,tb};
    }
    g.add(m);g.userData.minis.push(m);
  }
  const shared=kind==='bg'?null:box(2,1.2,2.4,MAT(C.violet,{m:0.4}),0,0.6,-5);if(shared)g.add(shared);
  Part(g,id+'-ENC-01','Casetas / recintos (x3)','ENC',g.userData.minis[1],[0,5,0],{estimated:true});
  Part(g,id+'-OPT-01','Telescopios (x3, 60-65 cm)','OPT',g.userData.minis[0],[-3,2,0],{estimated:true});
  if(shared)Part(g,id+'-INS-01','Espectrógrafo infrarrojo común (fibras)','INS',shared,[0,4,-3],{notes:'Un único espectrógrafo infrarrojo recibe la luz de los tres telescopios',source:'extra'},[{tag:id+'-TT-001',name:'Temperatura del espectrógrafo',unit:'K',min:70,max:290,nominal:200}]);
  return g;
}

/* ----- SEST (histórico, 15 m) ----- */
function buildSEST(){
  const g=new THREE.Group();g.userData.kind='dish';
  const pts=[];for(let i=0;i<=20;i++){const r=i/20*7.5;pts.push(new THREE.Vector2(r,r*r/(4*6)))}
  const dish=mesh(new THREE.LatheGeometry(pts,40),MAT('#d9dde1',{m:0.4,r:0.5,side:THREE.DoubleSide}),0,0,0);dish.rotation.x=-Math.PI/2.6;
  const pivot=new THREE.Group();pivot.position.y=11;pivot.add(dish);g.add(pivot);
  const tower=cyl(1.4,2.4,10.5,MAT('#aeb3b8',{m:0.3}),0,5.2,0,16);g.add(tower);
  const quad=new THREE.Group();for(let i=0;i<4;i++){const s=cyl(0.08,0.08,7,MAT(C.dark),0,0,0,5);s.position.set(Math.cos(i*Math.PI/2)*1.2,3.5,Math.sin(i*Math.PI/2)*1.2+0);s.rotation.x=0;s.position.y=0;quad.add(s)}
  const sub=sph(0.5,MAT(C.dark),0,6.5,3.4);pivot.add(sub);
  Part(g,'SEST-ENC-01','Plato reflector de 15 m','OPT',pivot,[0,6,0],{notes:'Telescopio submilimétrico sueco-ESO, dado de baja',source:'decom'});
  Part(g,'SEST-MNT-01','Torre y montura','MNT',tower,[0,-5,0],{estimated:true});
  return g;
}
