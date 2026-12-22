'use strict';
/* ===== Modelos 3D de los nuevos complejos (geometría procedural, dimensiones aproximadas = ESQ salvo las citadas) ===== */
const pK=(tag,name,unit,min,max,nominal,extra)=>Object.assign({tag,name,unit,min,max,nominal},extra||{});

/* ----- Recinto del UT a partir del modelo 3D oficial de ESO (3dmodel_003, crédito ESO) ----- */
let _VLTD=null;
function vltDomeData(){
  if(_VLTD||typeof VLTDOME==='undefined')return _VLTD;
  const dec=(b,T)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new T(u.buffer)};
  const S=0.0344/VLTDOME.q,OZ=5.45*VLTDOME.q;
  const tl=new THREE.TextureLoader(),tex={};
  for(const k in VLTDOME.t){const t=tl.load(VLTDOME.t[k]);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(THREE.sRGBEncoding)t.encoding=THREE.sRGBEncoding;tex[k]=t}
  const geos={};
  for(const n in VLTDOME.g){const d=VLTDOME.g[n];const p=dec(d.p,Int16Array),uv=dec(d.u,Float32Array),ix=dec(d.i,d.b?Uint32Array:Uint16Array);
    const pf=new Float32Array(p.length);for(let i=0;i<p.length;i+=3){pf[i]=p[i]*S;pf[i+1]=p[i+1]*S;pf[i+2]=(p[i+2]-OZ)*S}
    let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pf,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(ix,1));
    g=g.toNonIndexed();g.computeVertexNormals();geos[n]=g}
  _VLTD={geos,tex};return _VLTD;
}
function splitByX(g){const P=g.attributes.position.array,U=g.attributes.uv.array,N=g.attributes.normal.array;const A={p:[],u:[],n:[]},B={p:[],u:[],n:[]};
  for(let t=0;t<P.length/9;t++){const cx=(P[t*9]+P[t*9+3]+P[t*9+6])/3,o=cx<0?A:B;for(let k=0;k<9;k++){o.p.push(P[t*9+k]);o.n.push(N[t*9+k])}for(let k=0;k<6;k++)o.u.push(U[t*6+k])}
  return [A,B].map(o=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));return q})}
function buildVLTDome(){
  const D=vltDomeData();if(!D)return null;
  const g=new THREE.Group();const mats=[];
  const M=(col,map,o)=>{const m=new THREE.MeshStandardMaterial(Object.assign({color:col,roughness:0.55,metalness:0.08,side:THREE.DoubleSide},o||{}));if(map)m.map=map;mats.push(m);return m};
  const mWall=M('#ffffff',D.tex.wall),mRoof=M('#ffffff',D.tex.roof),mDoor=M('#ffffff',D.tex.door),mMetal=M('#d2d6da',D.tex.metal,{metalness:0.25}),mFund=M('#ffffff',D.tex.fund,{roughness:0.9,metalness:0}),mGlass=M('#2a3b4c',null,{roughness:0.15,metalness:0.6}),mFrame=M('#9aa2aa',null,{metalness:0.5});
  const pick=n=>n==='WindowsFrames'?mFrame:/^(Windows|windows)/.test(n)?mGlass:n==='DomeTop'?mRoof:n==='Center'?mWall:/^(bottom|walls|pilars|base|telescopeFloor|door)$/.test(n)?mFund:mMetal;
  let doors=null;
  for(const n in D.geos){if(n==='MainDoors'){const ab=splitByX(D.geos[n]);const L=new THREE.Group(),R=new THREE.Group();L.add(new THREE.Mesh(ab[0],mDoor));R.add(new THREE.Mesh(ab[1],mDoor));g.add(L);g.add(R);doors=[L,R];continue}
    const m=new THREE.Mesh(D.geos[n],pick(n));m.castShadow=true;m.receiveShadow=true;g.add(m)}
  return {g,doors,mats};
}

/* ----- Telescopio de 8,2 m del VLT (UT) ----- */
function buildUT(id,nm,ins){
  const g=new THREE.Group();const u=g.userData;u.kind='ntt';const R=15,H=26;u.doorH=H;u.door={scale:{y:1},position:{y:0}};
  const encG=new THREE.Group();g.add(encG);
  const mE=MAT('#e6eaee',{r:0.55,m:0.25,op:1,side:THREE.DoubleSide});
  const W=27,D=27,T=0.7,OW=13,SILL=7;
  const mDoor=MAT('#3b4047',{r:0.5,m:0.35,op:1,side:THREE.DoubleSide});const mRoof=MAT('#bfc5cb',{r:0.55,m:0.3,op:1,side:THREE.DoubleSide});
  const sideW=(w,h,d,x,y,z,mt)=>{const b=box(w,h,d,mt||mE,x,y,z);encG.add(b);return b};
  sideW(W,H,T,0,H/2,-D/2);sideW(T,H,D,-W/2,H/2,0);sideW(T,H,D,W/2,H/2,0);
  const pw=(W-OW)/2;sideW(pw,H,T,-(OW/2+pw/2),H/2,D/2);sideW(pw,H,T,(OW/2+pw/2),H/2,D/2);sideW(OW,SILL,T,0,SILL/2,D/2);
  sideW(pw,0.8,D,-(OW/2+pw/2),H+0.4,0,mRoof);sideW(pw,0.8,D,(OW/2+pw/2),H+0.4,0,mRoof);
  const band=box(W+0.2,0.5,D+0.2,MAT('#7d868f',{r:0.5,m:0.4,op:1}),0,9,0);encG.add(band);
  const mkDoor=sg=>{const dg=new THREE.Group();const f=box(OW/2,H-SILL,0.9,mDoor,0,(H-SILL)/2+SILL,0);const lid=box(OW/2,0.9,D,mDoor,0,H+1.25,-(D/2+0.7));dg.add(f);dg.add(lid);dg.position.set(sg*OW/4,0,D/2+0.7);encG.add(dg);dg.userData.x0=sg*OW/4;return dg};
  const dL=mkDoor(-1),dR=mkDoor(1);u.doorL=dL;u.doorR=dR;
  u.openFn=o=>{dL.position.x=dL.userData.x0-OW/2*o*0.98;dR.position.x=dR.userData.x0+OW/2*o*0.98};
  u.enc=encG;u.flaps=[];u.encMats=[mE,mDoor,mRoof];
  const ESO=buildVLTDome();u.esoDome=!!ESO;
  if(ESO){while(encG.children.length)encG.remove(encG.children[0]);encG.add(ESO.g);u.doorL=ESO.doors[0];u.doorR=ESO.doors[1];
    u.openFn=o=>{ESO.doors[0].position.x=2.71*(1-o)-6.5*o;ESO.doors[1].position.x=-2.71*(1-o)+6.5*o};u.encMats=ESO.mats}
  const base=cyl(R+0.6,R+1.2,1.6,MAT(C.concrete,{r:0.9}),0,0.8,0,48);g.add(base);
  Part(g,id+'-BLD-01','Cimentación y base','BLD',base,[0,-4,0],{estimated:true});
  Part(g,id+'-ENC-01','Recinto cilíndrico compacto rotatorio','ENC',encG,[0,26,0],{notes:ESO?'Geometría del modelo 3D oficial de ESO (3dmodel_003, crédito ESO), escalado a 28,5 m de alto':'Edificio compacto de temperatura controlada que gira con el telescopio',source:ESO?'eso_vlt3d':'eso_vlt'},[pK(id+'-WT-001','Viento en el recinto','m/s',0,30,6,{site:'SITE-WIND'})]);
  const az=new THREE.Group();az.position.y=ESO?7.5:1.6;g.add(az);u.az=az;
  const turn=cyl(6.2,6.2,1.1,MAT(C.dark,{m:0.6}),0,0.6,0,40);az.add(turn);
  Part(g,id+'-MNT-01','Plato de azimut','MNT',turn,[0,-3,0],{estimated:true},[pK(id+'-AZ-001','Posición de azimut','°',-270,270,0,{live:'ha'})]);
  const armM=MAT('#39434e',{m:0.6,r:0.5});
  const armL=box(1.6,12,2.4,armM,-5.6,6.8,0),armR=box(1.6,12,2.4,armM,5.6,6.8,0);az.add(armL);az.add(armR);
  Part(g,id+'-MNT-02','Brazo izquierdo de la horquilla','MNT',armL,[-8,0,0],{estimated:true});
  Part(g,id+'-MNT-03','Brazo derecho de la horquilla','MNT',armR,[8,0,0],{estimated:true});
  const pl1=box(4.2,0.5,5,MAT(C.steel,{m:0.6}),-8.6,5.4,0),pl2=box(4.2,0.5,5,MAT(C.steel,{m:0.6}),8.6,5.4,0);az.add(pl1);az.add(pl2);
  Part(g,id+'-MNT-04','Plataforma Nasmyth A','MNT',pl1,[-12,0,0],{estimated:true});
  Part(g,id+'-MNT-05','Plataforma Nasmyth B','MNT',pl2,[12,0,0],{estimated:true});
  const alt=new THREE.Group();alt.position.y=9.2;az.add(alt);u.alt=alt;
  const tm=MAT('#c8d0d8',{m:0.6,r:0.4,side:THREE.DoubleSide,op:1});u.tubeMat=tm;
  const tube=cyl(4.5,4.5,12.5,tm,0,0,0,32,true);alt.add(tube);
  Part(g,id+'-OPT-01','Estructura del tubo','OPT',tube,[0,0,5],{estimated:true});
  const m1=cyl(4.1,4.1,0.5,MAT('#8aa6b8',{m:0.95,r:0.12}),0,-5.4,0,64);alt.add(m1);
  Part(g,id+'-OPT-02','Espejo primario M1 (8,2 m)','OPT',m1,[0,-14,0],{notes:'Diámetro de 8,2 m en vitrocerámica (ZeroDur)',source:'eso_vlt'},[pK(id+'-M1-TT-001','Temperatura espejo M1','°C',-5,25,10)]);
  const cell=cyl(4.4,4.4,0.9,MAT('#4a525b',{m:0.5}),0,-6.3,0,40);alt.add(cell);
  Part(g,id+'-OPT-03','Celda de M1 y actuadores','OPT',cell,[0,-20,0],{estimated:true});
  const m2=cyl(0.62,0.62,0.2,MAT('#8aa6b8',{m:0.95,r:0.12}),0,5.4,0,28);alt.add(m2);
  Part(g,id+'-OPT-04','Espejo secundario M2','OPT',m2,[0,13,0],{estimated:true});
  const sp=new THREE.Group();for(let i=0;i<4;i++){const s=box(8.6,0.08,0.14,MAT(C.dark),0,5.3,0);s.rotation.y=i*Math.PI/4;sp.add(s)}alt.add(sp);
  Part(g,id+'-OPT-05','Araña de soporte M2','OPT',sp,[0,9,0],{estimated:true});
  const m3=cyl(0.8,0.8,0.12,MAT('#8aa6b8',{m:0.95,r:0.12}),0,-2.2,0,28);m3.scale.z=0.72;m3.rotation.x=Math.PI/4;alt.add(m3);
  Part(g,id+'-OPT-06','Espejo terciario M3 (plano)','OPT',m3,[0,-8,3],{estimated:true});
  const trun=cyl(0.8,0.8,13.2,MAT(C.steel,{m:0.7}),0,0,0,16);trun.rotation.z=Math.PI/2;alt.add(trun);
  Part(g,id+'-MNT-06','Eje de altura','MNT',trun,[0,0,-7],{estimated:true});
  const cab=box(5,3,5,MAT('#7a8590',{m:0.3}),0,1.7,-10);g.add(cab);
  Part(g,id+'-CTL-01','Gabinete de control y electrónica','CTL',cab,[0,0,-14],{estimated:true},[pK(id+'-CAB-TT-001','Temperatura del gabinete','°C',10,45,24)]);
  // instrumentos
  const cols={NA:-8.6,NB:8.6};let k=0;
  ins.forEach(it=>{
    const col=it.col||['#5b6fa8','#a8745b','#5ba88a','#a85b8e','#8a8f5b'][k++%5];
    let m,ex;
    if(it.f==='NA'||it.f==='NB'){m=box(2.6,2.4,3.4,MAT(col,{m:0.4}),cols[it.f],6.9,0);az.add(m);ex=[it.f==='NA'?-9:9,2,0]}
    else if(it.f==='C'){m=box(2.4,2,2.4,MAT(col,{m:0.4}),0,-7.9,0);alt.add(m);ex=[0,-9,0]}
    else if(it.f==='CO'){m=box(7,2.8,4.4,MAT(col,{m:0.4}),0,1.4,0);m.position.set(-24,1.4,-18);g.add(m);ex=[-18,0,-10]}
    else{m=box(2.2,1.8,2.2,MAT(col,{m:0.4}),0,9.4,5.2);az.add(m);ex=[0,4,8]}
    Part(g,id+'-INS-'+it.n,it.name,'INS',m,ex,{notes:it.note||'Instrumento instalado según la lista de ESO',source:it.src||'eso_parins'},[pK(id+'-'+it.n+'-TT-001','Temperatura del detector','°C',-200,25,it.t!==undefined?it.t:-120)]);
  });
  return g;
}

/* ----- Telescopio auxiliar (AT) con el modelo 3D oficial de ESO (3dmodel_007, crédito ESO) ----- */
let _ATG=null;
function atGeos(){
  if(_ATG||typeof ATMODEL==='undefined')return _ATG;
  const dec=(b,T)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new T(u.buffer)};
  _ATG={};for(const n in ATMODEL.g){const d=ATMODEL.g[n];const p=dec(d.p,Int16Array),ix=dec(d.i,d.b?Uint32Array:Uint16Array);const pf=new Float32Array(p.length);for(let i=0;i<p.length;i++)pf[i]=p[i]/ATMODEL.q;
    let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pf,3));g.setIndex(new THREE.BufferAttribute(ix,1));
    if(/^(shellA|shellB|lower|arch)$/.test(n)){g.computeVertexNormals()}else{g=g.toNonIndexed();g.computeVertexNormals()}
    _ATG[n]=g}
  return _ATG;
}
function buildATeso(id){
  const G=atGeos();if(!G)return null;
  const g=new THREE.Group();const u=g.userData;u.kind='at';const mats=[];
  const M=(c,o)=>{const m=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.5,metalness:0.1,side:THREE.DoubleSide},o||{}));mats.push(m);return m};
  const mWhite=M('#f1f3f5'),mShell=M('#eef1f4',{roughness:0.35}),mBlue=M('#2d5fae',{metalness:0.3}),mHyd=M('#b8bec5',{metalness:0.45}),mDark=M('#4a5058',{metalness:0.4}),mLamp=M('#ffd34d',{emissive:'#6a5200'}),mDoor=M('#e3e6e9');
  const COL={body:mWhite,lower:mShell,shellA:mShell,shellB:mShell,arch:mDark,blue:mBlue,hydr:mHyd,handles:mDark,lamps:mLamp,ladder:mHyd,door:mDoor};
  const rot=new THREE.Group();g.add(rot);u.rot=rot;
  const pieces={};
  for(const n in G){const m=new THREE.Mesh(G[n],COL[n]||mWhite);m.castShadow=true;m.receiveShadow=true;pieces[n]=m;
    if(n==='shellA'||n==='shellB'||n==='arch'||n==='ladder'){const piv=new THREE.Group();piv.position.set(0,3.34,0);m.position.set(0,-3.34,0);piv.add(m);rot.add(piv);pieces[n+'P']=piv}else rot.add(m)}
  // telescopio interior (esquemático)
  const tm=MAT('#c9d0d7',{m:0.6,r:0.35,side:THREE.DoubleSide});
  const fork=new THREE.Group();fork.position.y=2.75;rot.add(fork);
  fork.add(box(0.14,0.9,0.3,MAT(C.dark,{m:0.5}),-0.75,0.35,0));fork.add(box(0.14,0.9,0.3,MAT(C.dark,{m:0.5}),0.75,0.35,0));
  const tube=new THREE.Group();tube.position.y=0.65;fork.add(tube);
  const tb=cyl(0.62,0.62,1.9,tm,0,0.55,0,20,true);tube.add(tb);
  const m1=cyl(0.9*0.6,0.9*0.6,0.06,MAT('#9fb9c8',{m:0.9,r:0.15}),0,-0.35,0,28);tube.add(m1);
  u.fork=fork;u.tube=tube;u.pieces=pieces;u.encMats=mats;
  u.openFn=o=>{if(pieces.shellAP)pieces.shellAP.rotation.x=o*2.75;if(pieces.shellBP)pieces.shellBP.rotation.x=-o*2.75;const rb=pieces.shellBP?pieces.shellBP.rotation.x:0;if(pieces.archP)pieces.archP.rotation.x=rb;if(pieces.ladderP)pieces.ladderP.rotation.x=rb};
  u.pointFn=(dt,az,alt,open)=>{const th=Math.PI-az-Math.PI/2;rot.rotation.y+=(((th-rot.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI)*Math.min(1,dt*1.5);/* el tubo se inclina a lo largo de la abertura (eje x), entre los dos cascos */tube.rotation.x=0;tube.rotation.z=-(Math.PI/2-alt)*open;u.openFn(open)};
  const encG=new THREE.Group();
  Part(g,id+'-ENC-01','Recinto compacto del AT (modelo ESO)','ENC',pieces.lower,[0,1.5,0],{notes:'Geometría del modelo 3D oficial de ESO (3dmodel_007, crédito ESO), simplificada para la web; escala aproximada (unos 5,5 m de alto)',source:'eso_at3d'},[{tag:id+'-ZT-001',name:'Apertura del domo',unit:'%',min:0,max:100,nominal:0,live:'dome'}]);
  Part(g,id+'-ENC-02','Casco superior A','ENC',pieces.shellA,[0,3,-1.5],{source:'eso_at3d'});
  Part(g,id+'-ENC-03','Casco superior B','ENC',pieces.shellB,[0,3,1.5],{source:'eso_at3d'});
  Part(g,id+'-MNT-01','Patas hidráulicas y gatos de nivelación','MNT',pieces.hydr,[0,-1.5,0],{notes:'El AT se traslada entre estaciones; las patas lo fijan al suelo',source:'eso_at3d'});
  Part(g,id+'-BLD-01','Cuerpo / base del transportador','BLD',pieces.body,[0,-0.8,0],{source:'eso_at3d'});
  Part(g,id+'-OPT-01','Tubo óptico 1,8 m (esquemático)','OPT',tb,[0,2.5,0],{estimated:true});
  Part(g,id+'-OPT-02','Espejo primario 1,8 m','OPT',m1,[0,1.5,0],{notes:'Apertura de 1,8 m',source:'eso_vlt'},[{tag:id+'-TT-001',name:'Temperatura espejo primario',unit:'°C',min:-5,max:25,nominal:9}]);
  return g;
}

/* ----- Telescopio auxiliar de 1,8 m (VLTI) ----- */
function buildAT(id){return buildATeso(id)||smallTelescope({id,R:3.3,wallH:3.2,apert:1.8,color:'#dfe3e6',instrName:'Relevo óptico hacia el túnel del VLTI',instrNote:'Telescopio auxiliar móvil de 1,8 m',detT:-30,slit:0.9})}

/* ----- Laboratorio y túnel del VLTI ----- */
function buildVLTI(){
  const g=new THREE.Group();g.userData.kind='static';
  const lab=box(30,6,16,MAT('#bfb8a8',{r:0.9}),0,3,0);g.add(lab);const roof=box(31,0.5,17,MAT('#6a645a'),0,6.2,0);g.add(roof);
  Part(g,'VLTI-BLD-01','Edificio del laboratorio del VLTI','BLD',lab,[0,0,0],{estimated:true});
  const tun=box(120,2.4,3,MAT('#8a857b',{r:0.95}),-75,1.2,0);g.add(tun);
  Part(g,'VLTI-TUN-01','Túnel de luz hacia los telescopios','UTL',tun,[0,-4,0],{notes:'Túneles subterráneos que llevan la luz desde los UT y AT al laboratorio',source:'eso_partel',estimated:false});
  const dl=new THREE.Group();for(let i=0;i<6;i++){const rail=box(24,0.3,0.5,MAT(C.steel,{m:0.7}),0,0.6,-5.4+i*2.2);const car=box(1.4,0.8,0.8,MAT(C.copper,{m:0.5}),-4+i*1.5,1.1,-5.4+i*2.2);dl.add(rail);dl.add(car)}dl.position.set(0,0,0);g.add(dl);
  Part(g,'VLTI-OPT-01','Líneas de retardo','OPT',dl,[0,5,0],{notes:'Igualan los caminos ópticos de los telescopios (cantidad estimada)',estimated:true},[pK('VLTI-DL-POS-001','Posición del carro 1','m',0,120,40)]);
  const gv=box(3,2.4,4,MAT('#3f6aa8',{m:0.4}),9,1.6,3);const mt=box(3,2.4,4,MAT('#a8553f',{m:0.4}),0,1.6,3);g.add(gv);g.add(mt);
  Part(g,'VLTI-INS-01','GRAVITY (combinador de haces)','INS',gv,[12,6,3],{notes:'Instrumento de segunda generación del VLTI',source:'eso_vltins'},[pK('VLTI-GRV-TT-001','Temperatura del criostato','K',50,300,80)]);
  Part(g,'VLTI-INS-02','MATISSE (espectro-interferómetro)','INS',mt,[0,6,3],{notes:'Espectro-interferómetro del VLTI',source:'eso_vltins'},[pK('VLTI-MAT-TT-001','Temperatura del criostato','K',20,300,40)]);
  return g;
}

/* ----- Antena / plato genérico (APEX, ALMA, CTAO) ----- */
function dishGeo(R,f,seg){const pts=[];for(let i=0;i<=14;i++){const r=i/14*R;pts.push(new THREE.Vector2(r,r*r/(4*f)))}return new THREE.LatheGeometry(pts,seg||36)}
function buildDish(s){
  const g=new THREE.Group();const u=g.userData;u.kind='dish';const R=s.R,f=s.f||R*0.4;
  const pH=s.pedH||R*0.5,yk=s.yokeH||R*0.9;
  const fnd=cyl(R*0.32,R*0.4,0.8,MAT(C.concrete,{r:0.9}),0,0.4,0,24);g.add(fnd);
  Part(g,s.id+'-BLD-01','Fundación de hormigón','BLD',fnd,[0,-3,0],{estimated:true});
  const ped=cyl(R*0.17,R*0.22,pH,MAT(s.body||'#d9dde1',{m:0.3}),0,pH/2+0.8,0,24);g.add(ped);
  Part(g,s.id+'-MNT-01','Pedestal y rodamiento de azimut','MNT',ped,[0,-2,0],{estimated:true});
  const az=new THREE.Group();az.position.y=pH+0.8;g.add(az);u.az=az;
  const yM=MAT(s.body||'#d9dde1',{m:0.3,r:0.5});
  const yL=box(R*0.08,yk,R*0.25,yM,-R*0.22,yk/2,0),yR=box(R*0.08,yk,R*0.25,yM,R*0.22,yk/2,0);az.add(yL);az.add(yR);
  const yoke=new THREE.Group();yoke.add(yL);yoke.add(yR);az.add(yoke);
  Part(g,s.id+'-MNT-02','Horquilla (yugo)','MNT',yoke,[0,R*0.5,0],{estimated:true});
  const el=new THREE.Group();el.position.y=yk;az.add(el);u.el=el;
  const dm=MAT(s.dish||'#eef0f2',{m:0.5,r:0.3,side:THREE.DoubleSide});
  const dish=mesh(dishGeo(R,f),dm,0,-R*R/(4*f)*0.5,0);el.add(dish);
  Part(g,s.id+'-OPT-01',s.dishName||'Reflector principal','OPT',dish,[0,R*0.7,0],{notes:s.dishNote||'',source:s.dishSrc,estimated:!s.dishSrc},[pK(s.id+'-SURF-RMS','Error de superficie (SIM)','µm',0,100,s.rms||25)]);
  const back=cyl(R*0.55,R*0.28,R*0.3,MAT(C.steel,{m:0.5}),0,-R*0.2,0,16);el.add(back);
  Part(g,s.id+'-MNT-03','Estructura de soporte del reflector','MNT',back,[0,-R*0.7,0],{estimated:true});
  const leg=new THREE.Group();for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;const L=f+R*0.1;const c=cyl(R*0.012,R*0.012,L,MAT(C.dark),Math.sin(a)*R*0.45,L/2-R*R/(4*f)*0.55,Math.cos(a)*R*0.45,6);const tilt=Math.atan2(R*0.45,L);c.rotation.z=-Math.sin(a)*tilt;c.rotation.x=Math.cos(a)*tilt;leg.add(c)}el.add(leg);
  Part(g,s.id+'-OPT-02',s.legName||'Cuadrípode','OPT',leg,[0,R*1.1,0],{estimated:true});
  const sub=cyl(R*s.subk||R*0.1,R*(s.subk||0.1),R*0.02,MAT('#9fb9c8',{m:0.9,r:0.15}),0,f,0,24);sub.position.y=f-R*R/(4*f)*0.5;el.add(sub);
  Part(g,s.id+'-OPT-03',s.subName||'Subreflector','OPT',sub,[0,R*1.8,0],{estimated:true},[pK(s.id+'-SUB-POS','Posición del subreflector (SIM)','mm',-5,5,0.4)]);
  const cab=box(R*0.3,R*0.26,R*0.3,MAT('#c0c6cc',{m:0.3}),0,-R*0.43,0);el.add(cab);
  Part(g,s.id+'-CAB-01',s.cabName||'Cabina de recepción','CTL',cab,[0,-R*1.2,0],{estimated:true},[pK(s.id+'-CAB-TT-001','Temperatura de cabina','°C',-5,30,12)]);
  (s.rx||[]).forEach((r,i)=>{const b=box(R*0.1,R*0.1,R*0.1,MAT(['#5b6fa8','#a8745b','#5ba88a','#a85b8e'][i%4],{m:0.4}),(i-0.5*(s.rx.length-1))*R*0.12,-R*0.43,R*0.18);el.add(b);
    Part(g,s.id+'-INS-0'+(i+1),r.name,'INS',b,[(i-0.5*(s.rx.length-1))*R*0.6,-R*1.2,R*1.1],{notes:r.note||'',source:r.src,estimated:!r.src},[pK(s.id+'-RX'+(i+1)+'-TT-001','Temperatura de la etapa fría','K',3,300,r.t||4)])});
  u.pointFn=(dt,az_,alt_,open)=>{const aa=lerp(1.35,alt_,open);u.az.rotation.y+=((Math.PI-az_-u.az.rotation.y+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,dt*1.2);u.el.rotation.x=Math.PI/2-aa};
  return g;
}
/* antena ligera para arreglos (instanciada muchas veces) */
const LITE={};
function antLite(R,col){
  const key=R+col;if(!LITE[key]){const f=R*0.4;LITE[key]={g:dishGeo(R,f,20),m:MAT(col,{m:0.4,r:0.4,side:THREE.DoubleSide}),pm:MAT('#e4e7ea',{m:0.3,r:0.6}),f}}
  const L=LITE[key];const g=new THREE.Group();
  const ped=cyl(R*0.15,R*0.2,R*0.5,L.pm,0,R*0.25,0,10);g.add(ped);
  const az=new THREE.Group();az.position.y=R*0.5;g.add(az);
  const yk=box(R*0.5,R*0.9,R*0.2,L.pm,0,R*0.45,0);az.add(yk);
  const el=new THREE.Group();el.position.y=R*0.9;az.add(el);
  el.add(mesh(L.g,L.m,0,-R*0.1,0));el.add(mesh(new THREE.CylinderGeometry(R*0.012,R*0.012,L.f,4),MAT(C.dark),0,L.f/2-R*0.1,0));
  g.userData={az,el};return g;
}
function arrayPoint(list){return (dt,az_,alt_,open)=>{const aa=lerp(1.35,alt_,open);list.forEach(a=>{a.userData.az.rotation.y=Math.PI-az_;a.userData.el.rotation.x=Math.PI/2-aa})}}

/* ----- Arreglo ALMA ----- */
function buildALMAold(){
  const g=new THREE.Group();const u=g.userData;u.kind='array';
  const main=new THREE.Group(),aca=new THREE.Group(),lst=[];
  const ptsMain=[],ptsAca=[];
  // espiral de configuración compacta + brazos extendidos (esquemático)
  for(let i=0;i<50;i++){const arm=i%3,t=Math.floor(i/3);const rr=28+t*t*1.15+(arm*7);const th=arm*2.094+t*0.55;ptsMain.push([Math.cos(th)*rr,Math.sin(th)*rr])}
  const acaC=[[0,0]];for(let i=0;i<15;i++){const th=i*0.98,rr=14+i*2.4;acaC.push([Math.cos(th)*rr*0.65-10,Math.sin(th)*rr*0.65+8])}
  ptsMain.forEach(p=>{const a=antLite(6,'#f4f5f6');a.position.set(p[0],0,p[1]);a.rotation.y=Math.random()*6;main.add(a);lst.push(a);u.pads=(u.pads||[]);u.pads.push([p[0],p[1],7])});
  acaC.forEach((p,i)=>{const big=i<4;const a=antLite(big?6:3.5,big?'#f4f5f6':'#eef1f3');a.position.set(p[0]-120,0,p[1]-90);aca.add(a);lst.push(a);u.pads.push([p[0]-120,p[1]-90,big?7:5])});
  g.add(main);g.add(aca);u.padsOff=true;
  Part(g,'ALMA-ARR-01','Arreglo principal (50 antenas de 12 m)','OPT',main,[0,0,0],{notes:'Se reconfigura entre 150 m y unos 16 km',source:'alma_trans'});
  Part(g,'ALMA-ACA-01','Atacama Compact Array (12 de 7 m + 4 de 12 m)','OPT',aca,[-60,0,-40],{notes:'Imagina estructuras de gran escala',source:'alma_nrao'});
  u.pointFn=arrayPoint(lst);return g;
}

/* ----- ELT ----- */
function beam(g,p,q,r,mat){const d=new THREE.Vector3().subVectors(q,p),L=d.length();const c=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L,6),mat);c.position.copy(p).addScaledVector(d,0.5);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());c.castShadow=true;g.add(c);return c}
function capHalf(R,H,sy,sign,mat){ // medio casquete esférico (z>0 o z<0)
  const geo=new THREE.SphereGeometry(R,40,18,0,Math.PI*2,0,Math.PI/2).toNonIndexed();const pa=geo.attributes.position;const keep=[],nrm=[];
  for(let i=0;i<pa.count;i+=3){const cz=(pa.getZ(i)+pa.getZ(i+1)+pa.getZ(i+2))/3;if(cz*sign>=-0.01)for(let k=0;k<3;k++){const x=pa.getX(i+k),y=pa.getY(i+k),z=pa.getZ(i+k);keep.push(x,y*sy,z);const l=Math.hypot(x,y,z)||1;nrm.push(x/l,y/l,z/l)}}
  const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(keep,3));g2.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));
  const mm=new THREE.Mesh(g2,mat);mm.castShadow=true;return mm}
function buildELTold(){
  const g=new THREE.Group();const u=g.userData;u.kind='cons';
  const R=44,WH=28,CAPH=46;
  const base=cyl(54,56,3,MAT(C.concrete,{r:0.9}),0,1.5,0,64);g.add(base);
  const ring=cyl(50,50,1.2,MAT('#9aa0a6',{r:0.7}),0,3.4,0,64);g.add(ring);
  Part(g,'ELT-BLD-01','Plataforma y cimentación','BLD',base,[0,-14,0],{notes:'La plataforma de la cima mide unos 220.000 m3 de movimiento de tierras',estimated:true});
  const svc=new THREE.Group();{const wmt=MAT('#eeeeea',{r:0.6}),gl=MAT('#2c343c',{m:0.5,r:0.3});svc.add(box(40,7,18,wmt,-6,3.5,-66));svc.add(box(18,5,12,wmt,24,2.5,-58));svc.add(box(40.2,1.6,18.2,gl,-6,4.6,-66));svc.add(box(18.2,1.2,12.2,gl,24,3,-58));const pl=cyl(76,78,0.4,MAT('#a49d92',{r:0.95}),0,0.05,0,72);pl.receiveShadow=true;svc.add(pl)}g.add(svc);
  Part(g,'ELT-BLD-02','Edificios auxiliares y explanada','BLD',svc,[-8,-6,-30],{notes:'Edificio bajo y blanco junto a la base de la cúpula y explanada pavimentada, según la ilustración de ESO; dimensiones estimadas',estimated:true});
  // estructura de acero de la cúpula (nervios y anillos)
  const frame=new THREE.Group();const fm=MAT('#6c7580',{m:0.6,r:0.5});
  [0.0,0.5,0.9].forEach((t,i)=>{const y=3+WH*t+ (i===2?0:0);const rr=R-1.4;const rg=new THREE.Mesh(new THREE.TorusGeometry(rr,0.55,6,64),fm);rg.rotation.x=Math.PI/2;rg.position.y=y+1;frame.add(rg)});
  for(let i=0;i<28;i++){const a=i*Math.PI/14;frame.add(cyl(0.45,0.45,WH,fm,Math.cos(a)*(R-1.4),3+WH/2,Math.sin(a)*(R-1.4),6))}
  for(let k=1;k<=4;k++){const th=k*Math.PI/2/5;const rr=(R-1.6)*Math.cos(th);const rg=new THREE.Mesh(new THREE.TorusGeometry(rr,0.4,6,48),fm);rg.rotation.x=Math.PI/2;rg.position.y=3+WH+(R-1.6)*Math.sin(th);frame.add(rg)}
  g.add(frame);
  Part(g,'ELT-ENC-01','Estructura de acero de la cúpula','ENC',frame,[0,40,0],{notes:'La cúpula mide 86 m de diámetro y 74 m de alto (ESO también cita 80 m)',source:'elt_cern'});
  // revestimiento según la ilustración de ESO: base blanca, franja de ventilación, tambor metálico y casquete con ranura y dos puertas
  const plane=new THREE.Plane(new THREE.Vector3(0,-1,0),0);u.clip=plane;
  const cm=new THREE.MeshStandardMaterial({color:'#dde3e9',roughness:0.22,metalness:0.55,side:THREE.DoubleSide,clippingPlanes:[plane],transparent:true,opacity:1});
  const wm=new THREE.MeshStandardMaterial({color:'#f1f1ee',roughness:0.6,metalness:0.05,side:THREE.DoubleSide,clippingPlanes:[plane]});
  const dk=new THREE.MeshStandardMaterial({color:'#2a3138',roughness:0.3,metalness:0.6,side:THREE.DoubleSide,clippingPlanes:[plane]});
  const Y0=3,SL=13;
  const baseW=mesh(new THREE.CylinderGeometry(R*1.03,R*1.05,10,72,1,true),wm,0,Y0+5,0);
  const band=mesh(new THREE.CylinderGeometry(R*1.012,R*1.012,6,72,1,true),dk,0,Y0+13,0);
  const mull=new THREE.InstancedMesh(new THREE.BoxGeometry(0.5,6.2,0.5),wm,72);{const o=new THREE.Object3D();for(let i=0;i<72;i++){const t=i/72*Math.PI*2;o.position.set(Math.cos(t)*R*1.02,Y0+13,Math.sin(t)*R*1.02);o.rotation.y=-t;o.updateMatrix();mull.setMatrixAt(i,o.matrix)}}
  const drum=mesh(new THREE.CylinderGeometry(R*1.005,R*1.005,WH-16,72,1,true),cm,0,Y0+16+(WH-16)/2,0);
  const ledge=new THREE.Mesh(new THREE.TorusGeometry(R*1.03,0.5,6,72),wm);ledge.rotation.x=Math.PI/2;ledge.position.y=Y0+10;
  const W=34,ZE=R*0.28;
  const capGeo=(rad,keep,sx,sz)=>{const G=new THREE.SphereGeometry(rad,180,54,0,Math.PI*2,0,Math.PI/2).toNonIndexed();const p=G.attributes.position;const ds=rad*Math.PI*2/180*0.6;
    for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);const rh=Math.hypot(x,z);
      for(const c of sx){if(Math.abs(Math.abs(x)-Math.abs(c))<ds&&Math.sign(x||1)===Math.sign(c||1)&&rh>Math.abs(c)){x=c;z=Math.sign(z||1)*Math.sqrt(Math.max(0,rh*rh-c*c))}}
      for(const c of sz){if(Math.abs(z-c)<ds&&rh>Math.abs(c)){z=c;x=Math.sign(x||1)*Math.sqrt(Math.max(0,rh*rh-c*c))}}
      p.setXYZ(i,x,y,z)}
    const P=[],N=[];for(let i=0;i<p.count;i+=3){const cx=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,cz=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;if(!keep(cx,cz))continue;for(let k=0;k<3;k++){const x=p.getX(i+k),y=p.getY(i+k),z=p.getZ(i+k),l=Math.hypot(x,y,z)||1;P.push(x,y,z);N.push(x/l,y/l,z/l)}}
    const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g2.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g2};
  const cap=new THREE.Mesh(capGeo(R,(x,z)=>!(Math.abs(x)<W/2&&z>-ZE),[-W/2,W/2],[-ZE]),cm);cap.position.y=Y0+WH;cap.castShadow=true;
  const ribs=new THREE.Group();[-W/2,W/2].forEach(c=>{const pts=[];for(let i=0;i<=40;i++){const t=-Math.asin(ZE/Math.sqrt(R*R-c*c))+i/40*(Math.PI/2+Math.asin(ZE/Math.sqrt(R*R-c*c)));const rr=Math.sqrt(R*R-c*c);pts.push(new THREE.Vector3(c,Math.cos(t)*rr*1.0+0,Math.sin(t)*rr))}
    const tb=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,0.7,6,false),dk);ribs.add(tb)});ribs.position.y=Y0+WH;
  const dN=new THREE.Group(),dS=new THREE.Group();dN.position.y=dS.position.y=Y0+WH;
  const DR=R*1.02,DW=W/2+2;
  dN.add(new THREE.Mesh(capGeo(DR,(x,z)=>x>=0&&x<DW&&z>-ZE-2,[0.001,DW],[-ZE-2]),cm));
  dS.add(new THREE.Mesh(capGeo(DR,(x,z)=>x<=0&&x>-DW&&z>-ZE-2,[-0.001,-DW],[-ZE-2]),cm));
  [dN,dS].forEach(d=>d.children[0].castShadow=true);
  const clad=new THREE.Group();[baseW,band,mull,drum,ledge,cap,ribs,dN,dS].forEach(m=>clad.add(m));g.add(clad);u.cladMat=cm;u.encMats=[cm,wm,dk];u.doorN=dN;u.doorS=dS;u.slitW=W;
  const lv=band;
  Part(g,'ELT-ENC-02','Revestimiento: tambor, casquete con ranura y dos puertas','ENC',clad,[0,48,0],{notes:'Forma según la ilustración de ESO: casquete plateado con una ranura de observación que cierran dos puertas curvas que se abren hacia los lados. Ancho de ranura (34 m) y proporciones estimadas; avance del revestimiento simulado según las cámaras web',source:'elt_web'});
  Part(g,'ELT-ENC-03','Franja de ventilación y base blanca del tambor','ENC',lv,[40,10,0],{notes:'Franja oscura con montantes y base blanca, como en la ilustración; cantidad y tamaño estimados',estimated:true});
  // estructura principal facetada
  const ms=new THREE.Group();ms.position.y=3;g.add(ms);u.ms=ms;
  const trk=cyl(40,40,1.4,MAT(C.dark,{m:0.6}),0,0.7,0,64);ms.add(trk);
  Part(g,'ELT-MNT-01','Riel y plataforma de azimut','MNT',trk,[0,-6,0],{estimated:true});
  const sm=MAT('#d3d9df',{m:0.55,r:0.4}),blue=MAT('#3b46b8',{m:0.3,r:0.5});
  // soportes azules + plataformas Nasmyth planas a ambos lados
  const legs=new THREE.Group();[[-1,-1],[-1,1],[1,-1],[1,1]].forEach(q=>{beam(legs,new THREE.Vector3(q[0]*30,1,q[1]*10),new THREE.Vector3(q[0]*17,24,q[1]*9),0.9,blue)});
  ms.add(legs);
  Part(g,'ELT-MNT-02','Soportes de la estructura de azimut (azules)','MNT',legs,[0,-4,0],{notes:'La estructura principal pesa unas 3.500 toneladas',source:'potw2629a'});
  const plA=box(26,0.9,30,MAT('#8f98a2',{m:0.5}),-34,10,0),plB=box(26,0.9,30,MAT('#8f98a2',{m:0.5}),34,10,0);ms.add(plA);ms.add(plB);
  Part(g,'ELT-MNT-03','Plataformas Nasmyth (izquierda y derecha)','MNT',plA,[-18,0,0],{estimated:true});
  Part(g,'ELT-MNT-05','Plataforma Nasmyth derecha','MNT',plB,[18,0,0],{estimated:true});
  const alt=new THREE.Group();alt.position.y=26;ms.add(alt);u.alt=alt;
  // tubo: poliedro (octágono) de celosía
  const tubeG=new THREE.Group();alt.add(tubeG);const N=8;
  const ringPts=(y,r)=>Array.from({length:N},(_,i)=>{const a=i*2*Math.PI/N+Math.PI/N;return new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r)});
  const lv0=ringPts(-22,16),lv1=ringPts(-6,23),lv2=ringPts(10,23),lv3=ringPts(24,13);
  [[lv0,lv1],[lv1,lv2],[lv2,lv3]].forEach(([A,B])=>{for(let i=0;i<N;i++){const j=(i+1)%N;beam(tubeG,A[i],B[i],0.45,sm);beam(tubeG,A[i],B[j],0.32,sm);}});
  [lv0,lv1,lv2,lv3].forEach(L=>{for(let i=0;i<N;i++)beam(tubeG,L[i],L[(i+1)%N],0.5,sm)});
  for(let i=0;i<N;i+=2)beam(tubeG,lv3[i],new THREE.Vector3(0,26,0),0.3,sm);
  Part(g,'ELT-OPT-01','Tubo facetado de celosía del telescopio','OPT',tubeG,[0,0,30],{estimated:true});
  // M1 segmentado
  const cells=[];const d=1.2;for(let q=-20;q<=20;q++)for(let r=-20;r<=20;r++){const x=d*(q+r/2),z=d*(r*0.866);const rr=Math.hypot(x,z);if(rr>=4.2&&rr<=21)cells.push([x,z,rr])}
  cells.sort((a,b)=>a[2]-b[2]);const seg=cells.slice(0,798);
  const hg=new THREE.CylinderGeometry(0.66,0.66,0.12,6);const hm=new THREE.MeshStandardMaterial({color:'#9fb8c8',metalness:0.9,roughness:0.15});
  const im=new THREE.InstancedMesh(hg,hm,798);const dm=new THREE.Object3D();seg.forEach((c,i)=>{dm.position.set(c[0],-21,c[1]);dm.rotation.set(0,Math.PI/6,0);dm.updateMatrix();im.setMatrixAt(i,dm.matrix)});im.count=0;alt.add(im);u.m1=im;
  const cell=cyl(21.5,21.5,1.4,MAT('#555f69',{m:0.5}),0,-22,0,48);alt.add(cell);
  Part(g,'ELT-OPT-02','Espejo primario M1 (798 segmentos, 39 m)','OPT',im,[0,-30,0],{notes:'798 segmentos hexagonales; 978 m2 de área colectora; instalación prevista en 2028 (modelo simulado)',source:'elt_tl'},[pK('ELT-M1-SEG','Segmentos instalados (SIM)','u',0,798,0)]);
  Part(g,'ELT-OPT-03','Celda de M1 y soportes de segmentos','OPT',cell,[0,-38,0],{estimated:true});
  const m2=cyl(2.1,2.1,0.3,MAT('#8aa6b8',{m:0.95,r:0.12}),0,22,0,32);alt.add(m2);
  Part(g,'ELT-OPT-04','Espejo secundario M2 (convexo, 4,25 m)','OPT',m2,[0,34,0],{notes:'M2 convexo asférico de 4,25 m, completo en 2026',source:'elt_tl'});
  const m3=cyl(1.9,1.9,0.3,MAT('#8aa6b8',{m:0.95,r:0.12}),0,-8,0,32);alt.add(m3);
  Part(g,'ELT-OPT-05','Espejo terciario M3','OPT',m3,[0,-14,4],{notes:'M3 previsto para 2027',source:'elt_tl'});
  const m4=cyl(1.2,1.2,0.2,MAT('#a8c0d0',{m:0.95,r:0.1}),0,-13,0,24);alt.add(m4);
  Part(g,'ELT-OPT-06','Espejo adaptativo M4','OPT',m4,[0,-18,-3],{notes:'Unidad adaptativa M4: instalación prevista en 2028',source:'elt_tl'});
  const m5=cyl(1.3,1.3,0.2,MAT('#8aa6b8',{m:0.95,r:0.12}),0,-16,0,24);m5.scale.z=0.8;alt.add(m5);
  Part(g,'ELT-OPT-07','Espejo M5 (inclinado)','OPT',m5,[0,-22,5],{notes:'M5: instalación prevista en 2028',source:'elt_tl'});
  const ax=cyl(1.2,1.2,70,MAT(C.steel,{m:0.7}),0,0,0,16);ax.rotation.z=Math.PI/2;alt.add(ax);
  Part(g,'ELT-MNT-04','Eje de altura','MNT',ax,[0,0,-16],{estimated:true});
  const insL=[['MICADO','Cámara de infrarrojo cercano; entre los primeros instrumentos','elt_roof','#5b6fa8',-8,-6],['METIS','Imager y espectrógrafo de infrarrojo medio; entre los primeros instrumentos','elt_roof','#a8745b',8,-6],['HARMONI','Espectrógrafo de campo integral (aún en diseño en 2025)','elt_instr','#5ba88a',-8,6],['MORFEO','Óptica adaptativa multi-conjugada (aún en diseño en 2025)','elt_instr','#a85b8e',8,6]];
  insL.forEach((q,i)=>{const bx=(i<2?-1:1)*0;const b=box(5,5,5,MAT(q[3],{m:0.4,op:0.9}),(i%2?1:-1)*36,12.5,(i<2?-6:7));ms.add(b);Part(g,'ELT-INS-0'+(i+1),q[0],'INS',b,[(i%2?1:-1)*48,20,(i<2?-8:9)],{notes:q[1],source:q[2]},[pK('ELT-'+q[0]+'-STAT','Avance de fabricación (SIM)','%',0,100,[60,60,40,45][i])])});
  const lg=cyl(0.4,0.5,2.4,MAT('#b84a3a',{m:0.3}),12,-2,12,10);alt.add(lg);
  Part(g,'ELT-UTL-01','Unidad de láser guía (LGSU)','UTL',lg,[22,0,10],{notes:'Unidades de láser para estrellas guía artificiales',estimated:true});
  u.pointFn=(dt,az_,alt_,open)=>{if(SITE&&SITE.progress)setELTProgress(u,SITE.progress(),g.position.y);
    const ex=(explode.asset&&explode.asset.obj===g)?explode.e:0;const done=SITE&&SITE.progress&&SITE.progress()>=1;
    const tgt=Math.max(ex,window.ELT_OPEN?1:0,done?open:0);u.dOpen=(u.dOpen||0)+(tgt-(u.dOpen||0))*Math.min(1,(dt||0.016)*1.2);
    const A=u.dOpen*1.05;u.doorN.rotation.z=-A;u.doorS.rotation.z=A;
    u.alt.rotation.x+=((u.dOpen*0.6)-u.alt.rotation.x)*Math.min(1,(dt||0.016)*0.8)};
  return g;
}
function setELTProgress(u,p,y0){
  const clad=SITE.clad?SITE.clad():clamp((p-0.45)/0.5,0,1);u.clip.constant=(y0||0)+clad*80+0.1;
  const n=Math.floor(798*(SITE.segs?SITE.segs():clamp((p-0.78)/0.2,0,1)));if(u.m1.count!==n){u.m1.count=n;const part=u.m1.userData.part;if(part&&part.sensors[0])part.sensors[0].nominal=n}
  u.simN=n;
}

/* ----- CTAO-Sur: MST y SST ----- */
function buildMST(){return buildDish({id:'CTAO-MST',R:6,f:5.6,pedH:2.6,yokeH:5.4,body:'#cfd5db',dish:'#c9d1d9',subk:0.0001,dishName:'Reflector de facetas (Davies-Cotton, 12 m)',dishNote:'Telescopio mediano de 12 m',dishSrc:'cta_eso',legName:'Mástil de la cámara',subName:'Cámara en el plano focal (NectarCam, SIM)',cabName:'Electrónica y servos',rx:[{name:'Cámara NectarCam (MST)',note:'Cámara para MST citada en CTAO',src:'cta_fr',t:260}],rms:2000})}
function buildSST(){return buildDish({id:'CTAO-SST',R:2.15,f:2.8,pedH:1.4,yokeH:2.6,body:'#d3d8de',dish:'#c6ced6',subk:0.4,dishName:'Espejo primario (4,3 m)',dishNote:'Diseño de doble espejo Schwarzschild-Couder; primario de 4,3 m y secundario de 1,8 m',dishSrc:'cta_eso',legName:'Estructura del secundario',subName:'Espejo secundario (1,8 m)',cabName:'Electrónica y servos',rx:[{name:'Cámara del SST',note:'Cámara en el plano focal',t:260}],rms:2000})}
function buildCTAOArray(kind,n){
  const g=new THREE.Group();const u=g.userData;u.kind='array';const lst=[];const ghosts=[];const grp=new THREE.Group();g.add(grp);u.pads=[];u.padsOff=true;
  const R=kind==='mst'?6:2.15,col=kind==='mst'?'#cfd5db':'#d3d8de';u.items=[];
  for(let i=0;i<n;i++){const a=antLite(R,col);let x,z;
    if(kind==='mst'){const ring=i<5?0:1;const k=ring?i-5:i;const rr=ring?260:130,N=ring?9:5;const th=k/N*Math.PI*2+ring*0.3;x=Math.cos(th)*rr;z=Math.sin(th)*rr}
    else{const t=i/n;const th=i*2.399;const rr=60+Math.sqrt(i+0.5)*95;x=Math.cos(th)*rr;z=Math.sin(th)*rr}
    a.position.set(x,0,z);a.visible=false;grp.add(a);lst.push(a);u.items.push(a);u.pads.push([x,z,R*1.4]);const gh=new THREE.Mesh(new THREE.RingGeometry(R*0.9,R*1.3,24),new THREE.MeshBasicMaterial({color:'#e0a85a',transparent:true,opacity:0.7,side:THREE.DoubleSide}));gh.rotation.x=-Math.PI/2;gh.userData.ghost=1;gh.position.set(x,0.4,z);grp.add(gh);ghosts.push(gh)}
  u.pointFn=(dt,az_,alt_,open)=>{arrayPoint(lst)(dt,az_,alt_,open);const k=SITE&&SITE.installed?SITE.installed(kind):0;lst.forEach((a,i)=>{a.visible=i<k;ghosts[i].visible=i>=k})};
  return g;
}

/* ----- Edificio de oficinas con despiece (Vitacura) ----- */
function buildOffice(id,w,d,h,floors,col){
  const g=new THREE.Group();g.userData.kind='static';
  const fh=h/floors;
  const em=MAT('#2a2f35',{r:0.3,em:'#ffd98a',ei:0});NIGHT_MATS.push(em);
  const fnd=box(w+2,0.8,d+2,MAT(C.concrete,{r:0.9}),0,0.4,0);g.add(fnd);
  Part(g,id+'-BLD-01','Fundación y radier','BLD',fnd,[0,-6,0],{estimated:true});
  const slabs=new THREE.Group();for(let i=0;i<=floors;i++)slabs.add(box(w,0.4,d,MAT('#b8b2a4',{r:0.9}),0,0.8+i*fh,0));g.add(slabs);
  Part(g,id+'-BLD-02','Losas y estructura de pisos','BLD',slabs,[0,2,0],{estimated:true});
  const fac=new THREE.Group();const fm=MAT(col,{r:0.8,op:1});
  fac.add(box(w,h,0.5,fm,0,0.8+h/2,d/2));fac.add(box(w,h,0.5,fm,0,0.8+h/2,-d/2));fac.add(box(0.5,h,d,fm,w/2,0.8+h/2,0));fac.add(box(0.5,h,d,fm,-w/2,0.8+h/2,0));
  g.add(fac);u0(g).encMats=[fm];
  Part(g,id+'-ENC-01','Fachada y muros','ENC',fac,[0,0,14],{estimated:true});
  const gl=new THREE.Group();const n=Math.max(3,Math.floor(w/5));
  for(let f=0;f<floors;f++)for(let i=0;i<n;i++){const x=-w/2+(i+0.5)*(w/n);gl.add(box(w/n*0.6,fh*0.5,0.15,em,x,0.8+f*fh+fh*0.55,d/2+0.3,false));gl.add(box(w/n*0.6,fh*0.5,0.15,em,x,0.8+f*fh+fh*0.55,-d/2-0.3,false))}
  g.add(gl);
  Part(g,id+'-ENC-02','Ventanas','ENC',gl,[0,0,18],{estimated:true});
  const roof=box(w+1,0.6,d+1,MAT('#6a645a',{r:0.8}),0,0.8+h+0.3,0);g.add(roof);
  Part(g,id+'-ENC-03','Techumbre','ENC',roof,[0,10,0],{estimated:true});
  const hv=box(w*0.18,1.6,d*0.25,MAT('#9aa3ad',{m:0.5}),w*0.2,h+1.6,0);g.add(hv);
  Part(g,id+'-UTL-01','Climatización (HVAC)','UTL',hv,[0,16,0],{estimated:true},[pK(id+'-HVAC-TT-001','Temperatura de impulsión','°C',10,30,19)]);
  const el=box(w*0.1,2.6,d*0.12,MAT('#c0c6cc',{m:0.3}),-w*0.38,1.9,d*0.3);g.add(el);
  Part(g,id+'-CTL-01','Tablero eléctrico y UPS','CTL',el,[-10,0,8],{estimated:true},[pK(id+'-PWR-001','Potencia del edificio','kW',0,300,60,{site:'SITE-LOAD'})]);
  const srv=box(w*0.12,2.2,d*0.12,MAT('#2b3138',{m:0.5}),w*0.38,1.9,-d*0.3);g.add(srv);
  Part(g,id+'-CTL-02','Sala de comunicaciones y servidores','CTL',srv,[10,0,-8],{estimated:true},[pK(id+'-SRV-TT-001','Temperatura de sala','°C',15,35,22)]);
  return g;
}
function u0(g){return g.userData}

// ---- Plataforma del VLT y rieles de los AT (trazado ESQ según plano general de ESO) ----
const VLT_PLAT=[[-91.9, 119.7], [-94.0, 72.0], [-90.5, 59.0], [-22.5, -43.0], [-13.0, -52.5], [-0.0, -56.0], [13.0, -52.5], [77.0, -22.5], [86.5, -13.0], [98.9, 20.6], [46.8, 131.7], [-7.1, 171.1], [-59.8, 180.7], [-84.6, 150.0]];
const AT_TRACKS={"main": [[-81.9, 119.7], [69.3, 57.5]], "b1": [[-48.3, 108.7], [-59.8, 170.7]], "b2": [[-34.6, 102.2], [-42.2, 159.6]], "b3": [[-9.7, 91.8], [-14.2, 164.0]], "b4": [[30.3, 76.1], [23.4, 123.6]], "b5": [[43.6, 70.9], [39.7, 124.6]], "u1": [[32.2, 68.7], [43.0, 39.3]], "u2": [[41.8, 40.2], [88.9, 20.6]], "s0": [[-78.1, 118.1], [-77.5, 142.9]]};
const AT_STATIONS=[["main-1", -73.6, 116.3], ["main-2", -65.3, 112.9], ["main-3", -56.9, 109.4], ["main-4", -48.6, 106.0], ["main-5", -40.3, 102.6], ["main-6", -32.0, 99.2], ["main-7", -23.6, 95.7], ["main-8", -15.3, 92.3], ["main-9", -7.0, 88.9], ["main-10", 1.3, 85.5], ["main-11", 9.7, 82.0], ["main-12", 18.0, 78.6], ["main-13", 26.3, 75.2], ["main-14", 34.6, 71.8], ["main-15", 42.9, 68.3], ["main-16", 51.3, 64.9], ["main-17", 59.6, 61.5], ["main-18", 67.9, 58.1], ["b1-1", -49.9, 117.5], ["b1-2", -51.6, 126.4], ["b1-3", -53.2, 135.2], ["b1-4", -54.9, 144.1], ["b1-5", -56.5, 152.9], ["b1-6", -58.1, 161.8], ["b1-7", -59.8, 170.6], ["b2-1", -35.8, 111.1], ["b2-2", -37.0, 120.0], ["b2-3", -38.1, 129.0], ["b2-4", -39.3, 137.9], ["b2-5", -40.5, 146.8], ["b2-6", -41.7, 155.7], ["b3-1", -10.3, 100.8], ["b3-2", -10.8, 109.8], ["b3-3", -11.4, 118.7], ["b3-4", -11.9, 127.7], ["b3-5", -12.5, 136.7], ["b3-6", -13.1, 145.7], ["b3-7", -13.6, 154.7], ["b3-8", -14.2, 163.7], ["b4-1", 29.0, 85.0], ["b4-2", 27.7, 93.9], ["b4-3", 26.4, 102.8], ["b4-4", 25.1, 111.7], ["b4-5", 23.8, 120.6], ["b5-1", 42.9, 79.9], ["b5-2", 42.3, 88.9], ["b5-3", 41.6, 97.8], ["b5-4", 41.0, 106.8], ["b5-5", 40.3, 115.8], ["u1-1", 35.3, 60.3], ["u1-2", 38.4, 51.8], ["u1-3", 41.5, 43.4], ["u2-1", 50.1, 36.7], ["u2-2", 58.4, 33.3], ["u2-3", 66.7, 29.8], ["u2-4", 75.0, 26.4], ["u2-5", 83.3, 22.9], ["s0-1", -77.9, 127.1], ["s0-2", -77.7, 136.1]];
const AT_FIXED={AT1:'b1-3',AT2:'b3-4',AT3:'b5-3',AT4:'u2-3'};
function atStation(id){const s=AT_STATIONS.find(q=>q[0]===AT_FIXED[id]);return s?{x:s[1],z:s[2],st:s[0]}:null}
function sdPoly(x,z,P){let d=1e9,s=1;for(let i=0,j=P.length-1;i<P.length;j=i++){const ax=P[j][0],az=P[j][1],bx=P[i][0],bz=P[i][1];const ex=bx-ax,ez=bz-az,wx=x-ax,wz=z-az;const t=Math.max(0,Math.min(1,(wx*ex+wz*ez)/(ex*ex+ez*ez)));const dx=wx-ex*t,dz=wz-ez*t;d=Math.min(d,dx*dx+dz*dz);const c1=z>=az,c2=z<bz,c3=ex*wz>ez*wx;if((c1&&c2&&c3)||(!c1&&!c2&&!c3))s=-s}return s*Math.sqrt(d)}
function buildATPlatform(){
  const g=new THREE.Group();g.userData.pads=[];
  const sh=new THREE.Shape();VLT_PLAT.forEach((p,i)=>i?sh.lineTo(p[0],-p[1]):sh.moveTo(p[0],-p[1]));
  const pm=MAT('#5e5c58',{r:0.95,m:0,side:THREE.DoubleSide});
  const plat=new THREE.Mesh(new THREE.ShapeGeometry(sh),pm);plat.rotation.x=-Math.PI/2;plat.position.y=0.4;plat.receiveShadow=true;g.add(plat);
  const mC=MAT('#85827b',{r:0.9,m:0}),mR=MAT('#4c5156',{r:0.35,m:0.8}),mS=MAT('#d3cec2',{r:0.85,m:0});
  Object.values(AT_TRACKS).forEach(([a,b])=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ang=Math.atan2(-dz,dx);
    const t=new THREE.Group();t.position.set((a[0]+b[0])/2,0,(a[1]+b[1])/2);t.rotation.y=ang;
    t.add(box(L+3,0.3,3.4,mC,0,0.5,0));
    [-1.05,1.05].forEach(o=>t.add(box(L+3,0.14,0.16,mR,0,0.72,o)));
    t.traverse(m=>{if(m.isMesh){m.castShadow=false;m.receiveShadow=true}});g.add(t);
  });
  AT_STATIONS.forEach(s=>{
    const tr=AT_TRACKS[s[0].split('-')[0]];const ang=Math.atan2(-(tr[1][1]-tr[0][1]),tr[1][0]-tr[0][0]);
    const p=new THREE.Group();p.position.set(s[1],0,s[2]);p.rotation.y=ang;
    p.add(box(6.5,0.3,6.5,mS,0,0.47,0));
    g.add(p);
  });
  return g;
}

/* ----- ALMA: modelo 3D oficial de ESO (3dmodel_010), decodificado y con LOD ----- */
const ALMA_LAYOUT={"main":[[20.7,159.6],[14.6,143.7],[30.5,142.6],[4.7,156.3],[40.2,155.3],[28.4,175.9],[-6.6,141.1],[24.0,122.0],[2.8,126.2],[49.5,134.8],[-16.1,153.9],[-9.9,175.9],[5.7,190.1],[39.8,119.1],[29.8,194.3],[-21.3,131.9],[47.0,193.9],[65.7,133.1],[70.7,154.6],[-32.3,148.6],[60.6,117.9],[69.5,177.3],[21.3,209.9],[37.6,100.2],[1.4,209.9],[62.2,199.0],[-21.3,198.4],[-14.2,103.5],[83.2,168.0],[-44.3,159.2],[87.2,152.6],[-32.6,114.9],[-35.5,190.1],[39.7,218.4],[27.7,87.6],[6.0,88.1],[24.1,227.0],[-21.3,214.4],[-51.1,174.5],[65.2,95.0],[76.7,205.7],[-51.1,127.7],[-39.7,208.5],[-61.0,146.1],[-24.0,83.4],[56.7,238.3],[21.3,248.2],[-35.5,231.2],[39.7,248.2]],"tp":[[-2.8,53.9],[48.2,53.9],[28.4,71.7],[-7.4,79.2]],"seven":[[5.8,0.6],[2.8,11.3],[-6.2,-0.3],[-7.3,9.6],[15.7,-0.0],[2.7,-9.0],[19.0,11.8],[4.8,22.9],[-7.5,-10.2],[14.5,20.7],[-7.1,22.7],[-16.1,-3.0]],"free":[[-7.1,248.2],[-22.7,242.6],[44.0,265.2],[-21.3,259.6],[70.9,256.7],[28.4,269.5],[-5.7,273.8],[-93.6,83.7],[32.6,292.2],[-19.9,287.9],[-117.7,212.8],[-166.0,150.4],[-2.8,344.7],[96.5,368.8],[262.4,198.6],[-2.8,438.3],[253.9,319.1],[-168.8,-59.6],[-19.9,-136.2],[-279.4,184.4],[217.0,-79.4],[-80.9,487.9],[341.8,4.3],[192.9,492.2],[-350.4,35.5],[95.0,-242.6],[-292.2,415.6],[48.2,611.7],[486.5,191.5],[306.4,-242.6],[-472.3,227.0],[468.1,412.8],[-106.0,661.3],[462.4,-171.6],[-377.3,-238.3],[-177.0,695.0],[-185.8,-395.4],[537.6,-136.2],[165.2,-468.1],[55.3,-492.9],[165.2,-478.7],[-560.3,-158.9],[486.2,631.2],[147.5,-503.5],[172.3,-500.0],[76.6,-517.7],[62.4,-521.3],[-432.9,665.5],[151.1,-517.7],[-517.4,-280.1],[733.8,112.3],[213.1,943.3],[439.5,-569.7],[-790.4,386.5],[823.0,492.9],[-161.0,1021.3],[-423.4,-707.4],[840.8,-432.6],[-1013.8,-10.6],[790.5,1033.1],[1203.1,-44.9],[-12.1,-1044.3],[-760.3,1072.7],[396.9,1335.7],[-1348.9,62.1],[-1137.9,-627.7],[581.3,-1144.2],[-1325.3,786.1],[-813.5,-1133.0],[-1231.9,1207.4],[1277.0,-987.6],[1424.1,1320.9],[-320.6,-2450.4],[-329.1,-2452.1],[15.6,-12.8],[5.7,-18.5],[2.8,32.7],[-7.1,-20.2],[14.2,32.6],[39.7,32.6],[39.7,-22.7],[-35.5,-22.7],[-36.9,35.5]]};
const ALMA_DET=[-37.0, 74.1];
let _ALG=null;
function almaGeos(){
  if(_ALG||typeof ALMAMODEL==='undefined')return _ALG;
  const dec=(b,T)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new T(u.buffer)};
  const q=ALMAMODEL.m.q;_ALG={hi:{},lo:{}};
  for(const L of ['hi','lo'])for(const n in ALMAMODEL[L]){const d=ALMAMODEL[L][n];const p=dec(d.p,Int16Array),ix=dec(d.i,Uint16Array);const pf=new Float32Array(p.length);for(let i=0;i<p.length;i++)pf[i]=p[i]/q;
    let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pf,3));g.setIndex(new THREE.BufferAttribute(ix,1));
    if(/^(dish|sub|legs)$/.test(n))g.computeVertexNormals();else{g=g.toNonIndexed();g.computeVertexNormals()}
    _ALG[L][n]=g}
  return _ALG;
}
let _ALM=null;
function almaMats(){if(!_ALM)_ALM={body:MAT('#eef0f2',{m:0.2,r:0.5}),dish:MAT('#dfe4e8',{m:0.55,r:0.28,side:THREE.DoubleSide}),sub:MAT('#c3ccd3',{m:0.8,r:0.2}),legs:MAT('#e6e9ec',{m:0.3,r:0.45}),pad:MAT('#a49d91',{m:0,r:0.95}),cab:MAT('#d7dbdf',{m:0.25,r:0.5})};return _ALM}
function almaAnt(lod,s,withPad){
  const G=almaGeos();if(!G)return null;const g=G[lod],M=almaMats(),mm=ALMAMODEL.m;
  const a=new THREE.Group();const sh=m=>{m.castShadow=true;m.receiveShadow=true;return m};
  const parts={};
  if(withPad){parts.pad=sh(new THREE.Mesh(g.pad,M.pad));a.add(parts.pad)}
  parts.base=sh(new THREE.Mesh(g.base,M.body));a.add(parts.base);
  const az=new THREE.Group();az.position.y=mm.azY;a.add(az);parts.az=sh(new THREE.Mesh(g.az,M.body));az.add(parts.az);
  const el=new THREE.Group();el.position.set(0,mm.axY,mm.axZ);az.add(el);
  parts.dish=sh(new THREE.Mesh(g.dish,M.dish));parts.elst=sh(new THREE.Mesh(g.elst,M.cab));parts.sub=sh(new THREE.Mesh(g.sub,M.sub));parts.legs=sh(new THREE.Mesh(g.legs,M.legs));
  [parts.dish,parts.elst,parts.sub,parts.legs].forEach(m=>el.add(m));
  a.scale.setScalar(s||1);a.userData={az,el,parts};return a;
}
function padMesh(){const G=almaGeos();const m=new THREE.Mesh(G?G.lo.pad:new THREE.BoxGeometry(9,1.8,9),almaMats().pad);m.receiveShadow=true;if(!G)m.position.y=-0.9;const g=new THREE.Group();g.add(m);g.userData.ground=true;return g}
function buildALMA(){
  if(!almaGeos())return buildALMAold();
  const g=new THREE.Group();const u=g.userData;u.kind='array';u.pads=[];
  const main=new THREE.Group(),aca=new THREE.Group(),tpG=new THREE.Group(),padG=new THREE.Group(),lst=[];
  const put=(grp,p,s,pad)=>{const a=almaAnt('lo',s,pad);a.position.set(p[0],0,p[1]);grp.add(a);lst.push(a);u.pads.push([p[0],p[1],6])};
  ALMA_LAYOUT.main.forEach(p=>put(main,p,1,true));
  ALMA_LAYOUT.tp.forEach(p=>put(tpG,p,1,true));
  ALMA_LAYOUT.seven.forEach(p=>put(aca,p,7/12,true));
  ALMA_LAYOUT.free.forEach(p=>{const m=padMesh();m.position.set(p[0],0,p[1]);padG.add(m);u.pads.push([p[0],p[1],6])});
  [main,aca,tpG,padG].forEach(x=>g.add(x));
  Part(g,'ALMA-ARR-01','Arreglo principal: 49 antenas de 12 m (+1 de detalle)','OPT',main,[0,0,0],{notes:'El arreglo principal tiene 50 antenas de 12 m; una se muestra aparte como modelo de detalle. Configuración compacta mostrada; las distancias entre antenas se reconfiguran de 150 m a 16 km',source:'alma_eso'});
  Part(g,'ALMA-ACA-01','Atacama Compact Array: 12 antenas de 7 m','OPT',aca,[0,0,0],{notes:'Construidas por NAOJ/MELCO. Modelo de 12 m escalado a 7 m (las antenas de 7 m reales tienen un diseño distinto)',source:'eso_almaant'});
  Part(g,'ALMA-ACA-02','ACA: 4 antenas de 12 m (potencia total)','OPT',tpG,[0,0,0],{notes:'4 antenas de 12 m de NAOJ/MELCO forman parte del ACA; la ubicación sobre pads concretos es esquemática',source:'eso_almaant'});
  Part(g,'ALMA-PAD-01','Estaciones (pads) de hormigón libres','BLD',padG,[0,0,0],{notes:'Los transportadores colocan las antenas en pads de hormigón con precisión de pocos milímetros. Posiciones de pads tomadas del mapa de ESO (zona central de 3,4 × 4,1 km)',source:'alma_map'});
  u.pointFn=arrayPoint(lst);return g;
}
function buildALMA12(){
  const a=almaAnt('hi',1,true);if(!a)return buildDish({id:'ALMA12',R:6,f:4.8,pedH:3,yokeH:6.4});
  const g=new THREE.Group();g.add(a);const u=g.userData;u.kind='dish';u.az=a.userData.az;u.el=a.userData.el;const P=a.userData.parts;
  Part(g,'ALMA12-BLD-01','Pad de hormigón (estación)','BLD',P.pad,[0,-3,0],{notes:'Fundación sobre la que el transportador deposita la antena',source:'eso_almaant'});
  Part(g,'ALMA12-MNT-01','Base y rodamiento de azimut','MNT',P.base,[0,-1.5,0],{notes:'Montura altazimutal',source:'eso_3dalma'});
  Part(g,'ALMA12-MNT-02','Horquilla (yugo) y cojinetes de elevación','MNT',P.az,[0,1,0],{source:'eso_3dalma'},[pK('ALMA12-AZ-001','Error de apuntado (SIM; requisito 0,6″)','arcsec',0,3,0.5)]);
  Part(g,'ALMA12-OPT-01','Reflector principal de 12 m (paneles metálicos)','OPT',P.dish,[0,5,0],{notes:'Paneles metálicos, no espejo pulido; precisión de superficie de 25 µm o mejor. M1 de CFRP y aluminio',source:'eso_almaant'},[pK('ALMA12-SURF-RMS','Error de superficie (SIM; requisito ≤25 µm)','µm',0,60,18)]);
  Part(g,'ALMA12-OPT-02','Cuadrípode del subreflector','OPT',P.legs,[0,8,0],{source:'eso_3dalma'});
  Part(g,'ALMA12-OPT-03','Subreflector (M2, 0,75 m, aluminio)','OPT',P.sub,[0,11,0],{notes:'La pieza del modelo incluye la montura del M2',source:'alma_eso'},[pK('ALMA12-SUB-POS','Posición del subreflector (SIM)','mm',-5,5,0.3)]);
  Part(g,'ALMA12-CAB-01','Cabina de receptores (10 bandas)','INS',P.elst,[0,-3,2],{notes:'Bandas 1 a 10: 35-950 GHz (0,3-8,6 mm). Nueve de diez receptores instalados en cada antena; la décima en instalación. El WSU renovará receptores, digitalizadores y correlador hacia 2030',source:'eso_almarx'},[pK('ALMA12-CAB-TT-001','Temperatura de cabina (SIM)','°C',-5,30,15)]);
  u.pointFn=(dt,az_,alt_,open)=>{const aa=lerp(1.35,alt_,open);u.az.rotation.y+=((Math.PI-az_-u.az.rotation.y+Math.PI*3)%(Math.PI*2)-Math.PI)*Math.min(1,dt*1.2);u.el.rotation.x=Math.PI/2-aa};
  return g;
}

/* ----- ELT con el modelo oficial de ESO (ELT 3D Print model, STEP 1:200), simplificado ----- */
let _ELG=null;
function eltGeos(){if(_ELG||typeof ELTMODEL==='undefined')return _ELG;const dec=(b,T)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new T(u.buffer)};
  const q=ELTMODEL.m.q;_ELG={};for(const n in ELTMODEL.g){const d=ELTMODEL.g[n];const p=dec(d.p,Int16Array),ix=dec(d.i,Uint16Array);const pf=new Float32Array(p.length);for(let i=0;i<p.length;i++)pf[i]=p[i]/q;
    let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pf,3));g.setIndex(new THREE.BufferAttribute(ix,1));if(!/S$/.test(n))g=g.toNonIndexed();g.computeVertexNormals();_ELG[n]=g}return _ELG}

function eltTex(kind){const c=document.createElement('canvas');c.width=kind==='dome'?2048:1024;c.height=512;const x=c.getContext('2d');
  if(kind==='dome'){x.fillStyle='#d2d7dc';x.fillRect(0,0,2048,512);
    for(let y=0;y<512;y+=6){x.fillStyle=y%12?'#c3c9cf':'#e4e8ec';x.fillRect(0,y,2048,2)}
    for(let u=0;u<2048;u+=2048/48){x.fillStyle='#b9bfc6';x.fillRect(u,0,2,512)}
    const win=(p0)=>{for(let col=0;col<3;col++)for(let row=0;row<7;row++){const u=(p0+col*7)/360*2048,v=(48+row*5.2)/105*512;x.fillStyle='#39424b';x.fillRect(u,v,7/360*2048*0.78,5.2/105*512*0.62);x.fillStyle='#5d6873';x.fillRect(u,v,7/360*2048*0.78,2)}};
    win(76);win(263);
    x.fillStyle='#aab1b8';x.fillRect(0,(95/105)*512,2048,10);
  }else{x.fillStyle='#d9dde1';x.fillRect(0,0,1024,512);for(let u=0;u<1024;u+=8){x.fillStyle='#bfc5cb';x.fillRect(u,0,3,512);x.fillStyle='#eef1f3';x.fillRect(u+3,0,1,512)}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if(THREE.SRGBColorSpace)t.colorSpace=THREE.SRGBColorSpace;return t}
function shellUV(geo,c,r,kind){const p=geo.attributes.position,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){const x=p.getX(i)-c[0],y=p.getY(i)-c[1],z=p.getZ(i)-c[2];const L=Math.hypot(x,y,z)||1;const th=Math.acos(Math.max(-1,Math.min(1,y/L)));let ph=Math.atan2(x,z);if(ph<0)ph+=Math.PI*2;
    if(kind==='dome'){uv[i*2]=ph/(Math.PI*2);uv[i*2+1]=1-th/(105*Math.PI/180)}else{uv[i*2]=ph*r/8;uv[i*2+1]=th*r/30}}
  geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));return geo}
function doorTruss(edge,c,mat){const g=new THREE.Group();const P=edge.map(q=>new THREE.Vector3().fromArray(q));const C=new THREE.Vector3().fromArray(c);
  const off=(p,d)=>p.clone().add(C.clone().sub(p).normalize().multiplyScalar(d));
  const A=P.map(p=>off(p,0.6)),B=P.map(p=>off(p,3.2));
  const tube=(pts,r)=>new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),pts.length*3,r,6,false),mat);
  g.add(tube(A,0.45));g.add(tube(B,0.45));
  for(let i=0;i<P.length-1;i++){beam(g,A[i],B[i],0.22,mat);beam(g,A[i],B[i+1],0.18,mat)}
  return g}
function eltCrane(h,boom,col){const g=new THREE.Group();const m=MAT(col,{m:0.4,r:0.5}),dk=MAT('#30353a',{m:0.5});
  g.add(box(8,2.4,10,dk,0,1.2,0));g.add(box(5,3,6,m,0,3.9,0));
  const b=new THREE.Group();b.position.set(0,5,2);b.rotation.x=-0.42;g.add(b);
  for(const sx of[-1,1])for(const sz of[-1,1])beam(b,new THREE.Vector3(sx*0.9,0,sz*0.9),new THREE.Vector3(sx*0.5,boom,sz*0.5),0.12,m);
  for(let k=0;k<boom;k+=3){beam(b,new THREE.Vector3(-0.8,k,0.8),new THREE.Vector3(0.8,k+1.5,0.8),0.07,m);beam(b,new THREE.Vector3(-0.8,k,-0.8),new THREE.Vector3(0.8,k+1.5,-0.8),0.07,m)}
  const tip=new THREE.Vector3(0,boom,0);b.localToWorld?0:0;
  const tw=tip.clone().applyEuler(b.rotation).add(b.position);beam(g,tw,new THREE.Vector3(tw.x,tw.y-h*0.6,tw.z),0.05,dk);
  return g}
function buildELT(){
  const G=eltGeos();if(!G)return buildELTold();const M=ELTMODEL.m;
  const g=new THREE.Group();const u=g.userData;u.kind='cons';
  const plane=new THREE.Plane(new THREE.Vector3(0,-1,0),0);u.clip=plane;
  const sh=m=>{m.castShadow=true;m.receiveShadow=true;return m};
  const mBase=MAT('#e6e7e6',{r:0.7,m:0.05}),mAz=MAT('#c9d0d7',{m:0.45,r:0.45}),mAlt=MAT('#eef1f4',{m:0.35,r:0.4});
  const cm=new THREE.MeshStandardMaterial({color:'#d4d9de',roughness:0.42,metalness:0.38,side:THREE.DoubleSide,clippingPlanes:[plane],transparent:true,opacity:1});
  const base=sh(new THREE.Mesh(G.base,mBase));g.add(base);
  const pl=cyl(78,80,0.4,MAT('#a49d92',{r:0.95}),0,-1.3,0,72);pl.receiveShadow=true;g.add(pl);
  Part(g,'ELT-BLD-01','Pilar del telescopio, galería y edificio auxiliar','BLD',base,[0,-10,0],{notes:'Geometría del modelo 3D oficial de ESO (maqueta 1:200), simplificada para la web',source:'eso_elt3d'});
  const domeG=new THREE.Group();g.add(domeG);u.domeG=domeG;
  const SHM=M.sh;shellUV(G.domeS,SHM.dome.c,SHM.dome.r,'dome');shellUV(G.doorLS,SHM.doorL.c,SHM.doorL.r,'door');shellUV(G.doorRS,SHM.doorR.c,SHM.doorR.r,'door');
  const cmD=cm.clone();cm.map=eltTex('dome');cm.bumpMap=cm.map;cm.bumpScale=0.6;cm.color.set('#ffffff');cmD.map=eltTex('door');cmD.bumpMap=cmD.map;cmD.bumpScale=0.8;cmD.color.set('#e2e6ea');cmD.clippingPlanes=[plane];
  const dome=sh(new THREE.Mesh(G.domeS,cm));domeG.add(dome);const dfit=sh(new THREE.Mesh(G.dome,MAT('#9aa3ab',{m:0.5,r:0.45})));domeG.add(dfit);
  Part(g,'ELT-ENC-01','Casquete de la cúpula','ENC',dome,[0,40,0],{notes:'La cúpula mide 86 m de diámetro y unos 80 m de alto. Superficie reconstruida como esfera ajustada al modelo de ESO (se omiten las nervaduras del revestimiento)',source:'eso_elt3d'});
  Part(g,'ELT-ENC-04','Carros (bogies), rieles de puertas, marco superior y persianas','ENC',dfit,[0,25,0],{notes:'La cúpula gira sobre carros en un riel circular',source:'eso_elt3d'});
  const trm=MAT('#3a4047',{m:0.6,r:0.45});const piv=(geo,sgn,key)=>{const p=new THREE.Group();p.position.fromArray(M.dA);const m=sh(new THREE.Mesh(geo,cmD));m.position.set(-M.dA[0],-M.dA[1],-M.dA[2]);p.add(m);if(M.edges&&M.edges[key]){const tr=doorTruss(M.edges[key],M.sh[key].c,trm);tr.position.copy(m.position);p.add(tr)}p.userData.sgn=sgn;domeG.add(p);return p};
  const dL=piv(G.doorLS,-1,'doorL'),dR=piv(G.doorRS,1,'doorR');u.doors=[dL,dR];u.dAx=new THREE.Vector3().fromArray(M.dB).sub(new THREE.Vector3().fromArray(M.dA)).normalize();
  Part(g,'ELT-ENC-02','Puerta corrediza izquierda de la cúpula','ENC',dL.children[0],[-30,20,0],{notes:'Las dos puertas se deslizan sobre rieles curvos y dejan una ranura de observación; avance del revestimiento simulado según las cámaras web',source:'eso_elt3d'});
  Part(g,'ELT-ENC-03','Puerta corrediza derecha de la cúpula','ENC',dR.children[0],[30,20,0],{source:'eso_elt3d'});
  u.cladMat=cm;u.encMats=[cm,cmD];
  const cr=new THREE.Group();const c1=eltCrane(70,62,'#e0b21c');c1.position.set(-66,0,30);c1.rotation.y=0.9;const c2=eltCrane(60,55,'#d8452b');c2.position.set(58,0,-52);c2.rotation.y=-2.3;cr.add(c1);cr.add(c2);g.add(cr);u.cranes=cr;
  Part(g,'ELT-UTL-02','Grúas de obra','UTL',cr,[0,0,0],{notes:'Las cámaras web del 2-dic-2026 muestran grúas alrededor de la cúpula. Tipo, cantidad y posición son esquemáticos; se ocultan cuando la simulación llega a la cúpula terminada (inicios de 2027, según el cronograma de ESO)',source:'elt_web'});
  const ms=new THREE.Group();g.add(ms);u.ms=ms;
  const az=sh(new THREE.Mesh(G.az,mAz));ms.add(az);
  Part(g,'ELT-MNT-01','Estructura de azimut y plataformas Nasmyth','MNT',az,[0,-4,0],{notes:'La estructura principal pesa unas 3.500 toneladas. Primeros instrumentos: MICADO y METIS; luego HARMONI y MORFEO',source:'potw2629a'});
  const alt=new THREE.Group();alt.position.fromArray(M.alt);ms.add(alt);u.alt=alt;
  const tube=sh(new THREE.Mesh(G.alt,mAlt));alt.add(tube);
  Part(g,'ELT-OPT-01','Estructura de altura (tubo) con M2 y espejos','OPT',tube,[0,0,30],{notes:'Incluye la unidad de M2 (convexo, 4,25 m) en lo alto',source:'eso_elt3d'});
  const m1=sh(new THREE.Mesh(G.m1,new THREE.MeshStandardMaterial({color:'#9fb8c8',metalness:0.9,roughness:0.15})));alt.add(m1);u.m1mesh=m1;
  const im=new THREE.InstancedMesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial(),1);im.count=0;im.visible=false;alt.add(im);u.m1=im;
  Part(g,'ELT-OPT-02','Espejo primario M1 (798 segmentos, 39 m)','OPT',im,[0,-30,0],{notes:'798 segmentos hexagonales; 978 m2 de área colectora; instalación prevista en 2028. En el modelo se muestra cuando la simulación llega a esa etapa',source:'elt_tl'},[pK('ELT-M1-SEG','Segmentos instalados (SIM)','u',0,798,0)]);
  const q0=new THREE.Quaternion();
  u.pointFn=(dt,az_,alt_,open)=>{if(SITE&&SITE.progress)setELTProgress(u,SITE.progress(),g.position.y);
    m1.visible=(u.simN||0)>0;u.cranes.visible=!(SITE&&SITE.domeDone&&SITE.domeDone());
    const ex=(explode.asset&&explode.asset.obj===g)?explode.e:0;const done=SITE&&SITE.progress&&SITE.progress()>=1;
    const tgt=Math.max(ex,window.ELT_OPEN?1:0,done?open:0);u.dOpen=(u.dOpen||0)+(tgt-(u.dOpen||0))*Math.min(1,(dt||0.016)*1.2);
    u.doors.forEach(d=>d.quaternion.setFromAxisAngle(u.dAx,d.userData.sgn*u.dOpen*0.62));
    u.alt.rotation.x+=((u.dOpen*0.6)-u.alt.rotation.x)*Math.min(1,(dt||0.016)*0.8)};
  return g;
}
