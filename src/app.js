'use strict';
/* ===== Escena, simulación e interfaz ===== */
const $=id=>document.getElementById(id);
const cv=$('cv');
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
renderer.localClippingEnabled=true;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
scene.fog=new THREE.Fog('#aab8c8',500,2600);
const camera=new THREE.PerspectiveCamera(50,1,0.6,30000);
camera.position.set(-300,215,380);
const controls=new THREE.OrbitControls(camera,cv);
controls.target.set(0,70,0);controls.enableDamping=true;controls.dampingFactor=0.08;
controls.maxPolarAngle=Math.PI*0.495;controls.minDistance=6;controls.maxDistance=1500;controls.update();

/* ----- Terreno y caminos (se reconstruyen por sitio) ----- */
let DEFS=[],CUR=null,terrainMesh=null,road=null,inner=null,EXTRA_ROADS=[];
const TINT={chajnantor:[.8,.7,.72],osf:[.96,.93,.9],vitacura:[.66,.74,.62],ctao:[1,.95,.9],armazones:[1,.97,.93],paranal:[1.03,.93,.84]};
function buildTerrain(S){
  const WORLD=S.world,SEG=S.seg,tn=TINT[S.id]||[1,1,1];
  const g=new THREE.PlaneGeometry(WORLD,WORLD,SEG,SEG);g.rotateX(-Math.PI/2);
  const pos=g.attributes.position,col=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),h=heightAt(x,z);pos.setY(i,h);
    const hx=heightAt(x+8,z),hz=heightAt(x,z+8);const sl=Math.min(1,Math.hypot(hx-h,hz-h)/8);
    const n=0.45+0.35*vnoise(x*0.045+z*0.05)+0.25*vnoise(x*0.2-z*0.17)+0.08*Math.sin(x*0.02)*Math.sin(z*0.017);
    const r0=0.60+0.12*n-0.18*sl,g0=0.47+0.1*n-0.16*sl,b0=0.33+0.08*n-0.12*sl;
    const hi=smooth(60,200,h)*0.12;
    col[i*3]=(r0-hi*0.4)*tn[0];col[i*3+1]=(g0-hi*0.45)*tn[1];col[i*3+2]=(b0-hi*0.4)*tn[2];
  }
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
  const t=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:THREE.DoubleSide}));t.receiveShadow=true;scene.add(t);
  /* faldón exterior: continúa el terreno más allá del borde para que nunca se vea el vacío */
  {const H=WORLD/2,R0=H*0.96,R1=WORLD*14,NR=48,NA=96;let eh=0;for(let k=0;k<64;k++){const a=k/64*Math.PI*2;eh+=heightAt(Math.cos(a)*H,Math.sin(a)*H)}eh/=64;
   const P=[],C=[],I=[];
   for(let j=0;j<=NR;j++){const r=R0*Math.pow(R1/R0,j/NR);for(let i=0;i<=NA;i++){const a=i/NA*Math.PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r;
     const w=smooth(H*1.1,H*2.2,r);let h=(1-w)*heightAt(x,z)+w*(eh+60*vnoise(x*0.0015+z*0.0012)+25*vnoise(x*0.004-z*0.003));
     if(Math.abs(x)<H&&Math.abs(z)<H)h-=2.5;
     P.push(x,h,z);const n=0.45+0.35*vnoise(x*0.01+z*0.012);C.push((0.60+0.12*n)*tn[0],(0.47+0.1*n)*tn[1],(0.33+0.08*n)*tn[2])}}
   for(let j=0;j<NR;j++)for(let i=0;i<NA;i++){const a=j*(NA+1)+i,b=a+NA+1;I.push(a,a+1,b,b,a+1,b+1)}
   const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));sg.setAttribute('color',new THREE.Float32BufferAttribute(C,3));sg.setIndex(I);sg.computeVertexNormals();
   const sk=new THREE.Mesh(sg,t.material);sk.receiveShadow=true;t.add(sk)}
  return t;
}
function ribbon(pts,w,color,lift,closed){
  const cur=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],0,p[1])),closed,'catmullrom',0.5);
  const N=Math.max(60,pts.length*14);const P=[],I=[];
  for(let i=0;i<=N;i++){const t=i/N,p=cur.getPoint(t),tg=cur.getTangent(t);const nx=-tg.z,nz=tg.x;const l=Math.hypot(nx,nz)||1;
    for(const s of[-1,1]){const x=p.x+nx/l*w/2*s,z=p.z+nz/l*w/2*s;P.push(x,heightAt(x,z)+lift,z)}}
  for(let i=0;i<N;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:1,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.receiveShadow=true;scene.add(m);return {cur,mesh:m};
}
function disposeTree(o){o.traverse(c=>{if(c.geometry)c.geometry.dispose()})}
/* ----- Cielo, estrellas, luces ----- */
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{sunDir:{value:new THREE.Vector3(0,1,0)},top:{value:new THREE.Color('#2a5a9a')},hor:{value:new THREE.Color('#b9c8d8')}},
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top;uniform vec3 hor;uniform vec3 sunDir;varying vec3 vP;void main(){vec3 d=normalize(vP);float h=clamp(d.y,0.,1.);vec3 c=mix(hor,top,pow(h,0.55));float s=max(dot(d,normalize(sunDir)),0.);c+=vec3(1.,.75,.45)*pow(s,24.)*0.35*step(-0.05,normalize(sunDir).y+0.1);gl_FragColor=vec4(c,1.);}'});
const sky=new THREE.Mesh(new THREE.SphereGeometry(4200,32,16),skyMat);scene.add(sky);
const starsG=new THREE.Group();scene.add(starsG);
{
  const N=4200,p=new Float32Array(N*3),c=new Float32Array(N*3);
  for(let i=0;i<N;i++){let x,y,z;
    if(false){ // banda tipo Vía Láctea
      const a=Math.random()*Math.PI*2,b=(Math.random()+Math.random()-1)*0.16;x=Math.cos(a)*Math.cos(b);y=Math.sin(b);z=Math.sin(a)*Math.cos(b);
      const t=0.9;const X=x,Y=y*Math.cos(t)-z*Math.sin(t),Z=y*Math.sin(t)+z*Math.cos(t);x=X;y=Y;z=Z;
    }else{x=Math.random()*2-1;y=Math.random()*2-1;z=Math.random()*2-1;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l}
    p[i*3]=x*4000;p[i*3+1]=y*4000;p[i*3+2]=z*4000;const b=0.5+Math.random()*0.5;c[i*3]=b;c[i*3+1]=b*(0.9+Math.random()*0.1);c[i*3+2]=b*(0.8+Math.random()*0.2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));
  const sm=new THREE.PointsMaterial({size:2.6,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:0,depthWrite:false,fog:false});
  starsG.add(new THREE.Points(g,sm));starsG.userData.mat=sm;
  starsG.userData.pole=new THREE.Vector3(0,Math.sin(29.2575*D2R),Math.cos(29.2575*D2R)); // polo sur celeste (z = sur)
}

/* ----- Vía Láctea (procedural, orientada respecto del polo celeste) ----- */
const mwMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide,fog:false,
 uniforms:{ng:{value:new THREE.Vector3(0,1,0)},gc:{value:new THREE.Vector3(1,0,0)},op:{value:0},up:{value:new THREE.Vector3(0,1,0)}},
 vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 ng;uniform vec3 gc;uniform vec3 up;uniform float op;varying vec3 vP;
 float h(vec3 p){p=fract(p*0.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n3(p);p*=2.07;a*=.5;}return s;}
 float ridge(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*(1.-abs(2.*n3(p)-1.));p*=2.11;a*=.5;}return s;}
 void main(){vec3 d=normalize(vP);float b=dot(d,ng);float cl=dot(d,gc);
  float wob=(fbm(d*2.5+7.)-.5)*0.16;float bb=b+wob;
  float cc=max(cl,0.);
  float halo=exp(-bb*bb/(2.*0.22*0.22));
  float core=exp(-bb*bb/(2.*(0.05+0.05*cc)*(0.05+0.05*cc)));
  float bulge=pow(cc,4.)*exp(-b*b/(2.*0.2*0.2));
  float cloud=fbm(d*8.+3.);float cl2=fbm(d*22.+5.);
  float star=smoothstep(.45,.85,fbm(d*40.+9.));
  float rift=exp(-pow(bb-0.02*cc,2.)/(2.*(0.018+0.02*cc)*(0.018+0.02*cc)))*smoothstep(.38,.7,ridge(d*6.+11.))*(0.45+0.6*cc);
  float fil=exp(-bb*bb/(2.*0.12*0.12))*smoothstep(.55,.8,ridge(d*16.+2.));
  float I=(0.30*halo+1.05*core*(0.45+0.9*cloud)+1.6*bulge)*(0.7+0.6*star)*(0.8+0.4*cl2);
  I*=1.-0.93*clamp(rift,0.,1.);I*=1.-0.55*fil;
  I+=0.05*halo*cl2;
  vec3 arm=vec3(.52,.62,.85),warm=vec3(1.,.8,.52),dust=vec3(.75,.5,.32);
  vec3 col=mix(arm,warm,clamp(bulge*1.6+core*0.35*cc+cc*cc*0.25,0.,1.));
  col=mix(col,dust,clamp(fil*0.5+rift*0.25,0.,1.)*.5);
  float sp=pow(h(floor(d*520.)),70.)*halo*1.4;
  float el=dot(d,up);float air=exp(-abs(el-0.02)/0.11)*step(-0.05,el)*0.55+exp(-max(el+0.05,0.)/0.3)*0.04;
  vec3 airc=vec3(.62,.27,.09)*air*(0.8+0.4*fbm(d*5.+1.));
  gl_FragColor=vec4((col*I+vec3(sp)+airc)*op*0.85,1.);}`});
const mwMesh=new THREE.Mesh(new THREE.SphereGeometry(3900,48,24),mwMat);mwMesh.renderOrder=-1;starsG.add(mwMesh);
const S_URBAN=()=>!!(CUR&&CUR.urban);
function updateMW(){const P=starsG.userData.pole.clone().normalize();let T=new THREE.Vector3(1,0,0);T.sub(P.clone().multiplyScalar(T.dot(P))).normalize();
  const a=62.87*D2R,ng=P.clone().multiplyScalar(Math.cos(a)).addScaledVector(T,Math.sin(a));
  const e1=P.clone().multiplyScalar(Math.sin(a)).addScaledVector(T,-Math.cos(a));const e2=new THREE.Vector3().crossVectors(ng,e1);
  const th=56.9*D2R;mwMat.uniforms.ng.value.copy(ng);mwMat.uniforms.gc.value.copy(e1.multiplyScalar(Math.cos(th)).addScaledVector(e2,Math.sin(th)))}
const hemi=new THREE.HemisphereLight('#bcd2ee','#6b5a45',0.7);scene.add(hemi);
const sunL=new THREE.DirectionalLight('#fff3dc',1.6);sunL.castShadow=true;
sunL.shadow.mapSize.set(2048,2048);const sc=sunL.shadow.camera;sc.left=-480;sc.right=480;sc.top=480;sc.bottom=-480;sc.near=10;sc.far=2200;sunL.shadow.bias=-0.0006;
scene.add(sunL);scene.add(sunL.target);
const inspL=new THREE.DirectionalLight('#ffffff',0);inspL.position.set(0.3,0.8,1);camera.add(inspL);scene.add(camera);
const moonL=new THREE.DirectionalLight('#6f86b8',0.0);moonL.position.set(-300,500,200);scene.add(moonL);
const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(55,16,12),new THREE.MeshBasicMaterial({color:'#fff1c9',fog:false}));scene.add(sunDisc);

/* ----- Activos ----- */
const assetRoot=new THREE.Group();scene.add(assetRoot);
const labelBox=$('labels');
const A=id=>ALL_ASSETS.find(a=>a.id===id);
let FIRSTSCOPE=null;
const OFFICIAL_GEOM=new Set(['UT1','UT2','UT3','UT4','AT1','AT2','AT3','AT4','ALMA','ALMA12','ELT']);
/* línea de color en la etiqueta = origen de la geometría 3D: verde REAL (modelo oficial de ESO), amarilla ESQ (modelado a partir de fotos y planos) */
function assetQ(d){if(d.q)return d.q;return OFFICIAL_GEOM.has(d.id)?'real':'esq'}
function placeAssets(){
  DEFS.forEach(d=>{
    const o=d.build();const a=d;a.obj=o;o.userData.asset=a;
    const y=heightAt(d.x,d.z);o.position.set(d.x,y,d.z);
    if(d.ry!==undefined)o.rotation.y=d.ry;
    assetRoot.add(o);(o.userData.parts||[]).forEach(p=>p.asset=a);
    o.traverse(m=>{m.userData.asset=a;if(m!==o&&m.userData&&m.userData.ground)m.position.y=heightAt(d.x+m.position.x,d.z+m.position.z)-y;if(m.userData&&m.userData.ghost)m.position.y=heightAt(d.x+m.position.x,d.z+m.position.z)-y+0.5;if(m!==o&&m.userData&&m.userData.az&&m.userData.el&&!m.userData.kind){m.position.y=heightAt(d.x+m.position.x,d.z+m.position.z)-y}});
    a.open=0;a.maintOff=false;a.tgt={az:Math.random()*6,alt:0.9+Math.random()*0.5};
    a.status='';
    if(d.label){const e=document.createElement('div');e.className='lbl';e.textContent=d.name.replace(/ \(.*\)/,'').replace('Telescopio ','');labelBox.appendChild(e);a.lbl=e}else a.lbl=null;
    if(d.cat==='historic'){o.traverse(m=>{if(m.material&&m.material.color){m.material=m.material.clone();const c=m.material.color;const l=(c.r+c.g+c.b)/3;c.setRGB(l*0.9+0.1,l*0.9+0.1,l*0.95+0.12);if(m.material.metalness>0.5)m.material.metalness=0.3}})}
    ALL_ASSETS.push(a);
  });
  ALL_ASSETS.forEach(a=>{a.lblY=new THREE.Box3().setFromObject(a.obj).max.y-a.obj.position.y+3});
  FIRSTSCOPE=ALL_ASSETS.find(a=>a.scope&&a.st!=='bld'&&a.label)||null;
}
function clearSite(){
  explode.asset=null;explode.e=0;explode.target=0;inspL.intensity=0;
  selA=null;selP=null;updateBox();
  while(assetRoot.children.length){const c=assetRoot.children[0];assetRoot.remove(c);disposeTree(c)}
  labelBox.innerHTML='';ALL_ASSETS.length=0;PADS.length=0;NIGHT_MATS.length=0;SOLAR_PANELS=null;
  [terrainMesh,road&&road.mesh,inner&&inner.mesh,...EXTRA_ROADS].forEach(m=>{if(m){scene.remove(m);m.geometry.dispose();m.children.forEach(c=>c.geometry&&c.geometry.dispose())}});
  terrainMesh=null;road=null;inner=null;EXTRA_ROADS=[];ALERTS.length=0;lastAlertKey={};
}
function loadSite(id){
  const S=SITES_ALL[id];if(!S)return;
  clearSite();CUR=S;SITE=S;startLiveWx(S);
  LAT=S.lat*D2R;BASEH=S.base||baseLS;
  Object.assign(CLIM,{w:0,t:0,rh:0,pwv:1.2,seeing:0,sqm:0},S.clim||{});
  DEFS=S.defs||LS_DEFS;
  DEFS.forEach(d=>{d._built=null});
  // construir objetos primero (para conocer sus pads), luego terreno y colocación
  const built=DEFS.map(d=>d.build());
  DEFS.forEach((d,i)=>{const u=built[i].userData;if(u.pads){u.pads.forEach(p=>addPad(d.x+p[0],d.z+p[1],p[2]))}else addPad(d.x,d.z,d.r)});
  let k=0;const orig=DEFS.map(d=>d.build);DEFS.forEach((d,i)=>{const b=built[i];d.build=()=>b});
  terrainMesh=buildTerrain(S);
  road=ribbon(S.roads.main,S.roads.w?S.roads.w+1.5:6.5,'#5d5448',S.roads.lift||0.25);inner=S.roads.inner?ribbon(S.roads.inner,3.6,'#6b6153',0.22,true):null;EXTRA_ROADS=(S.roads.extra||[]).map(p=>ribbon(p,S.roads.w||7,'#6e675a',(S.roads.lift||0.25)*0.9).mesh);
  placeAssets();
  DEFS.forEach((d,i)=>{d.build=orig[i]});
  vehicles.forEach((v,i)=>{v.onRoad=!inner||i<2;v.t=i*0.33});
  // cielo / luces / cámara
  starsG.userData.pole.set(0,Math.sin(Math.abs(S.lat)*D2R),Math.cos(Math.abs(S.lat)*D2R));updateMW();
  sc.left=-S.shadow;sc.right=S.shadow;sc.top=S.shadow;sc.bottom=-S.shadow;sc.updateProjectionMatrix();
  scene.fog.far=3000;
  controls.maxDistance=S.world*0.95;
  {const h0=S.id==='lasilla'?0:heightAt(0,0);S.dy=h0;const cy=Math.max(S.cam.p[1]+h0,heightAt(S.cam.p[0],S.cam.p[2])+40);S.dy=cy-S.cam.p[1];
    camera.position.set(S.cam.p[0],cy,S.cam.p[2]);controls.target.set(S.cam.t[0],S.cam.t[1]+h0,S.cam.t[2]);controls.update();fly=null;S.camAbs={p:[S.cam.p[0],cy,S.cam.p[2]],t:[S.cam.t[0],S.cam.t[1]+h0,S.cam.t[2]]}}
  // estado de UI
  LAYER.eso=LAYER.hosted=LAYER.historic=LAYER.support=LAYER.lodging=LAYER.energy=LAYER.monitor=LAYER.radio=LAYER.vlti=LAYER.cons=LAYER.office=LAYER.survey=true;
  YEAR=2026;yearMode=false;
  if(window.siteUI)window.siteUI(S);
  applyVisibility();
}
/* vehículos animados en el camino (modelos esquemáticos; recorridos SIMULADOS) */
const vehicles=[];
function wheel(r,w,x,z,g,list){const m=cyl(r,r,w,MAT('#1d1f22',{r:0.9}),0,0,0,14);m.rotation.x=Math.PI/2;const h=new THREE.Group();h.position.set(x,r,z);h.add(m);const hub=cyl(r*0.5,r*0.5,w+0.02,MAT('#9aa0a6',{m:0.6}),0,0,0,10);hub.rotation.x=Math.PI/2;h.add(hub);g.add(h);list.push(h)}
function beacon(g,x,y){const b=cyl(0.14,0.14,0.16,new THREE.MeshBasicMaterial({color:'#ff9a1f'}),x,y,0,10);g.add(b);return b}
function buildPickup(){const g=new THREE.Group(),W=[];const wm=MAT('#f3f4f5',{m:0.25,r:0.4}),gl=MAT('#1d2a36',{m:0.5,r:0.15});
  g.add(box(5.3,0.75,1.86,wm,0,0.95,0));g.add(box(2.5,0.95,1.8,wm,0.45,1.78,0));g.add(box(2.4,0.7,1.82,gl,0.5,1.85,0));
  g.add(box(1.9,0.5,1.86,wm,-1.65,1.55,0));g.add(box(1.85,0.08,1.7,MAT('#2a2d31'),-1.65,1.33,0));
  g.add(box(0.12,0.35,1.7,MAT('#2a2d31',{m:0.5}),2.66,0.95,0));g.add(box(0.16,0.12,1.9,MAT('#222'),2.6,0.55,0));
  const rb=box(0.25,0.12,1.2,MAT('#333'),0.45,2.32,0);g.add(rb);const bc=beacon(g,0.45,2.46);
  [[1.7,0.95],[1.7,-0.95],[-1.6,0.95],[-1.6,-0.95]].forEach(p=>wheel(0.4,0.3,p[0],p[1],g,W));
  return {g,W,bc,len:5.3,tipo:'Camioneta 4x4 de servicio',desc:'Camioneta doble cabina usada por el personal técnico para moverse entre los telescopios y edificios del sitio. Lleva baliza naranja, usual en vehículos de faena en Chile.',vmax:40}}
function buildMinibus(){const g=new THREE.Group(),W=[];const wm=MAT('#f1f2f3',{m:0.2,r:0.45}),gl=MAT('#1d2a36',{m:0.5,r:0.15});
  g.add(box(7.6,2.3,2.25,wm,0,1.85,0));g.add(box(5.6,0.75,2.28,gl,-0.5,2.25,0));g.add(box(0.1,0.9,2.0,gl,3.82,2.15,0));
  g.add(box(7.62,0.28,2.27,MAT('#1f5fa8',{m:0.3}),0,1.25,0));g.add(box(7.4,0.1,2.1,MAT('#d9dcdf'),0,3.05,0));
  const bc=beacon(g,2.8,3.15);
  [[2.6,1.0],[2.6,-1.0],[-2.4,1.0],[-2.4,-1.0]].forEach(p=>wheel(0.48,0.32,p[0],p[1],g,W));
  return {g,W,bc,len:7.6,tipo:'Minibús de personal',desc:'Traslada al personal entre la residencia o el campamento y los edificios técnicos, y en los cambios de turno.',vmax:35}}
function buildTanker(){const g=new THREE.Group(),W=[];const cm=MAT('#eef0f1',{m:0.25,r:0.4}),gl=MAT('#1d2a36',{m:0.5,r:0.15});
  g.add(box(10.6,0.4,2.2,MAT('#2b2e33',{m:0.4}),0,1.0,0));
  g.add(box(2.4,2.5,2.4,cm,4.1,2.25,0));g.add(box(0.1,1.0,2.1,gl,5.32,2.75,0));g.add(box(1.6,0.9,0.05,gl,4.2,2.75,1.21));g.add(box(1.6,0.9,0.05,gl,4.2,2.75,-1.21));
  const tk=cyl(1.15,1.15,7.0,MAT('#d3d7db',{m:0.3,r:0.35}),-1.3,2.4,0,22);tk.rotation.z=Math.PI/2;g.add(tk);
  for(const x of[-4.6,2.1]){const e=new THREE.Mesh(new THREE.SphereGeometry(1.15,18,10,0,Math.PI*2,0,Math.PI/2),MAT('#d3d7db',{m:0.3,r:0.35}));e.scale.y=0.3;e.rotation.z=x<0?Math.PI/2:-Math.PI/2;e.position.set(x+(x<0?-0.2:0.2),2.4,0);g.add(e)}
  for(let i=0;i<3;i++)g.add(box(0.1,0.05,2.34,MAT('#8f969d',{m:0.6}),-3.6+i*2.3,3.55,0));
  g.add(box(6.6,0.06,0.5,MAT('#8f969d',{m:0.6}),-1.3,3.58,0));
  const bc=beacon(g,4.1,3.6);
  [[4.2,1.05],[4.2,-1.05],[-2.6,1.05],[-2.6,-1.05],[-3.8,1.05],[-3.8,-1.05]].forEach(p=>wheel(0.52,0.4,p[0],p[1],g,W));
  return {g,W,bc,len:10.6,tipo:'Camión aljibe (agua)',dayOnly:true,desc:'Abastece de agua al sitio y circula solo de día (de noche no hay tránsito de camiones para no afectar las observaciones; regla supuesta). En Paranal el agua se trae en camiones desde Antofagasta (unos 60.000 litros al día, según ESO); en los otros sitios la ruta es ilustrativa.',vmax:30}}
[buildTanker,buildPickup,buildMinibus].forEach((f,i)=>{const v=f();const g=v.g;g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.userData.vehicle=true}});
  const hl=new THREE.PointLight('#fff2cc',0,30);hl.position.set(v.len/2+0.6,1.2,0);g.add(hl);g.userData.hl=hl;
  const lens=[0.75,-0.75].map(z=>{const l=box(0.06,0.22,0.36,new THREE.MeshBasicMaterial({color:'#5c5a50'}),v.len/2+0.02,1.15,z);g.add(l);return l});g.userData.lens=lens;
  scene.add(g);Object.assign(v,{t:i*0.33,sp:[0.0045,0.008,0.006][i],onRoad:true,kmh:0});vehicles.push(v);g.userData.veh=v});
let showVehicles=true,followV=null,SUN_ALT=1;

/* ----- Capas y filtros ----- */
const LAYER={eso:true,hosted:true,historic:true,support:true,lodging:true,energy:true,monitor:true};
let YEAR=2026,yearMode=false,showLabels=true,xray=false,mode='day';
function applyVisibility(){
  ALL_ASSETS.forEach(a=>{a.obj.visible=LAYER[a.cat]&&(!yearMode||YEAR>=a.start)});
}

/* ----- Simulación por activo ----- */
const ALERTS=[];let lastAlertKey={};
function pushAlert(key,txt,lvl){if(lastAlertKey[key])return;lastAlertKey[key]=1;ALERTS.unshift({t:dateLabel()+' '+hhmm(CLK.hour),txt,lvl});if(ALERTS.length>9)ALERTS.pop();renderAlerts()}
function clearAlert(key){delete lastAlertKey[key]}
function hhmm(h){const H=Math.floor(h),M=Math.floor((h-H)*60);return String(H).padStart(2,'0')+':'+String(M).padStart(2,'0')}
function health(a){return clamp(100-(hstr(a.id)%36)-CLK.day*0.15,35,100)}
function dayNight(sun){return {night:sun.alt<-12*D2R,twi:sun.alt<-0.5*D2R}}

function shutterMove(sh,open,envOp){/* compuerta de la rendija: sube y pasa por encima de la cúpula hacia atrás */
  const eo=envOp===undefined?1:envOp;sh.visible=true;sh.material.opacity=eo;sh.material.transparent=eo<1;sh.rotation.z=-clamp(open,0,1)*1.75}
function pointDome(a,dt,az,alt,open){
  const u=a.obj.userData;
  if(u.pointFn){u.pointFn(dt,az,alt,open);return}
  if(u.kind==='dome'){
    const dm=u.dome;const sh=dm.shutter;
    const th=Math.atan2(-Math.cos(az),-Math.sin(az));
    dm.dg.rotation.y+=(((th-dm.dg.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI)*Math.min(1,dt*1.5);
    shutterMove(sh,open,u.envOp)
    u.fork.rotation.y=Math.PI-az;u.tube.rotation.x=(Math.PI/2-alt);
  }else if(u.kind==='ntt'){
    const phi=Math.PI-az;u.enc.rotation.y+=(((phi-u.enc.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI)*Math.min(1,dt*1.2);
    u.az.rotation.y=phi;u.alt.rotation.x=Math.PI/2-alt;
    u.flaps.forEach((f,i)=>{f.rotation.x=-open*1.15});if(u.openFn)u.openFn(open);u.door.scale.y=1-0.97*open;{const H=u.doorH||18;u.door.position.y=H-H/2*u.door.scale.y}
  }else if(u.kind==='t36'){
    const dm=u.dome;const sh=dm.shutter;const th=Math.atan2(-Math.cos(az),-Math.sin(az));
    dm.dg.rotation.y+=(((th-dm.dg.rotation.y+Math.PI*3)%(Math.PI*2))-Math.PI)*Math.min(1,dt*1.2);
    shutterMove(sh,open,u.envOp)
    u.ha.rotation.y=dm.dg.rotation.y;u.dec.rotation.z=(Math.PI/2-alt)*clamp(open,0,1);
  }else if(u.kind==='triple'){
    u.minis.forEach((m,i)=>{
      if(m.userData.roof){m.userData.roof.position.x=open*3.2;m.userData.roof.position.y=2.7+0.01;m.userData.sc.rotation.y=Math.PI-az+i*0.1;m.userData.tb.rotation.x=(Math.PI/2-alt)*0.8}
      else{const dm=m.userData.dm;const sh=dm.shutter;shutterMove(sh,open,u.envOp);dm.dg.rotation.y=Math.atan2(-Math.cos(az+i*0.1),-Math.sin(az+i*0.1));m.userData.tb.rotation.x=(Math.PI/2-alt)*0.8}
    });
  }
}
function updateAssets(dt,sun,T){
  const wind=siteVal('SITE-WIND',T,sun.alt).v,rh=siteVal('SITE-RH',T,sun.alt).v,cl=cloudAt(T),pwv=siteVal('SITE-PWV',T,sun.alt).v;
  const nt=dayNight(sun).night;
  ALL_ASSETS.forEach(a=>{
    if(!a.scope||!a.obj.visible)return;
    if(a.st==='bld'){a.status='En construcción (no observa)';const u=a.obj.userData;if(u.pointFn)u.pointFn(dt,0,1.2,0);return}
    const wl=a.wl||15;let why='',ok=true;
    if(a.radio){
      if(wind>=wl){ok=false;why='Cerrado - viento '+wind.toFixed(1)+' m/s ≥ '+wl}
      else if(pwv>=4){ok=false;why='En espera - vapor de agua '+pwv.toFixed(1)+' mm (umbral SIM)'}
      else if(rh>=90){ok=false;why='Cerrado - humedad alta'}
    }else{
      if(!nt){ok=false;why='Cerrado - de día'}
      else if(wind>=wl){ok=false;why='Cerrado - viento '+wind.toFixed(1)+' m/s ≥ '+wl}
      else if(rh>=85){ok=false;why='Cerrado - humedad '+rh.toFixed(0)+' %'}
      else if(cl>0.85){ok=false;why='Cerrado - nubosidad'}
    }
    if(a.id==='EULER'&&(CLK.day%9===4)){ok=false;why='Mantenimiento programado (SIM)'}
    a.status=ok?'Observando':why;
    const key=a.id+'-w';
    if(a===FIRSTSCOPE||a.id==='T36'||a.id==='ALMA'){
      const act=a.radio||nt;
      if(act&&wind>=wl)pushAlert(key,'Cierre por viento de '+a.name.replace(/ \(.*\)/,'')+': '+wind.toFixed(1)+' m/s'+(a.id==='T36'?' (límite real 18 m/s)':' (umbral '+wl+' m/s)'),'warn');else if(wind<wl*0.85)clearAlert(key);
    }
    if(a===FIRSTSCOPE&&!a.radio){if(nt&&rh>=85)pushAlert('hum','Humedad ≥ 85 %: telescopios cerrados (umbral SIM)','warn');else if(rh<75)clearAlert('hum')}
    if(a.radio&&a.id==='ALMA'){if(pwv>=4)pushAlert('pwv','Vapor de agua alto ('+pwv.toFixed(1)+' mm): observación submilimétrica en espera (SIM)','warn');else if(pwv<3)clearAlert('pwv')}
    const target=ok?1:0;a.open+=(target-a.open)*Math.min(1,dt*0.35);
    if(a.open>0.03){a.tgt.az+=dt*0.004;a.tgt.alt=0.85+0.4*Math.sin(T*0.1+hstr(a.id))}
    if(explode.asset!==a||a.obj.userData.kind==='cons')pointDome(a,dt,a.tgt.az,a.tgt.alt,a.open);
  });
  // panel solar
  if(SOLAR_PANELS){const p=siteVal('PV-POWER',T,sun.alt).v;SOLAR_PANELS.emissiveIntensity=clamp(p/1500,0,1)*0.55}
}

/* ----- Despiece ----- */
const explode={asset:null,e:0,target:0};
function applyExplodeFrame(dt){
  if(!explode.asset)return;
  explode.e+=(explode.target-explode.e)*Math.min(1,dt*3);inspL.intensity=0.9*explode.e;
  if(explode.target===0&&explode.e<0.004){setExplode(explode.asset.obj,0);setEnclosureOpacity(explode.asset,xray?0.12:1);explode.e=0;inspL.intensity=0;explode.asset=null;return}
  setExplode(explode.asset.obj,explode.e);
  const u=explode.asset.obj.userData;
  // congelar apuntamiento al cenit para una lectura clara
  if(u.kind==='ntt'){u.alt.rotation.x*=0.9;u.az.rotation.y*=0.9}
  if(u.kind==='t36'){}
  if(u.kind==='dome'){u.tube.rotation.x*=0.9;u.fork.rotation.y*=0.9}
  // transparencia de recinto
  setEnclosureOpacity(explode.asset,Math.max(xray?0.12:1,1-explode.e*0.9));
}
function setEnclosureOpacity(a,op){
  const u=a.obj.userData;const mats=[];u.envOp=op;
  if(u.encMats)mats.push(...u.encMats);if(u.dome)mats.push(...u.dome.mats);
  if(u.kind==='triple')u.minis.forEach(m=>{if(m.userData.dm)mats.push(...m.userData.dm.mats);if(m.userData.encM)mats.push(...m.userData.encM)});
  mats.forEach(m=>{m.transparent=op<0.99;m.opacity=op;m.depthWrite=op>0.5;m.needsUpdate=true});
}
function xrayAll(on){ALL_ASSETS.forEach(a=>{const u=a.obj.userData;if(u.encMats||u.dome||u.kind==='triple')setEnclosureOpacity(a,on?0.12:1)})}

/* ----- Reloj, cielo y luces ----- */
const tmp=new THREE.Vector3();
function updateSky(sun){
  const sa=sun.alt,day=smooth(-6*D2R,12*D2R,sa),dusk=smooth(-18*D2R,2*D2R,sa);
  const top=new THREE.Color('#070b16').lerp(new THREE.Color('#2f6bb5'),day);
  const hor=new THREE.Color('#1a2438').lerp(new THREE.Color('#e08a52'),smooth(-14*D2R,-1*D2R,sa)).lerp(new THREE.Color('#bdd0e2'),day);
  skyMat.uniforms.top.value.copy(top);skyMat.uniforms.hor.value.copy(hor);skyMat.uniforms.sunDir.value.copy(sun.dir);
  scene.fog.color.copy(hor);scene.fog.near=lerp(260,520,day)*((SITE&&SITE.fogK)||1);scene.fog.far=lerp(1500,2800,day)*((SITE&&SITE.fogK)||1);sky.position.copy(camera.position);
  const night=1-dusk;
  starsG.userData.mat.opacity=clamp(night*1.15-cloudAt(clockT())*0.7,0,1);mwMat.uniforms.op.value=starsG.userData.mat.opacity*(S_URBAN()?0.15:1);starsG.updateMatrixWorld();mwMat.uniforms.up.value.set(0,1,0).transformDirection(new THREE.Matrix4().copy(starsG.matrixWorld).invert());
  const sidereal=(clockT()*15*1.0027)*D2R;
  starsG.quaternion.setFromAxisAngle(starsG.userData.pole,-sidereal);
  const sunUp=clamp(Math.sin(sa)*3,0,1);
  sunL.intensity=1.5*sunUp*(1-0.6*cloudAt(clockT()));
  sunL.color.set('#fff1d8').lerp(new THREE.Color('#ffb070'),1-clamp(Math.sin(sa)*3.5,0,1));
  sunL.position.copy(sun.dir).multiplyScalar(1200).add(controls.target);sunL.target.position.copy(controls.target);
  hemi.intensity=lerp(0.62,0.8,day);hemi.color.set('#9bb4dc').lerp(new THREE.Color('#cfe0f5'),day);hemi.groundColor.set('#3a3430').lerp(new THREE.Color('#7a6850'),day);
  moonL.intensity=0.5*night;
  sunDisc.position.copy(sun.dir).multiplyScalar(3600);sunDisc.visible=sa>-0.02;
  const n=smooth(-4*D2R,-14*D2R,sa);
  NIGHT_MATS.forEach(m=>{m.emissiveIntensity=n*0.9});
  SUN_ALT=sa;
  vehicles.forEach(v=>{v.g.userData.hl.intensity=n*1.4;v.g.userData.lens.forEach(l=>l.material.color.set(n>0.3?'#fff4c8':'#5c5a50'))});
  renderer.setClearColor(hor);
}

/* ----- Selección ----- */
const ray=new THREE.Raycaster();const mouse=new THREE.Vector2();
let selA=null,selP=null,boxHelper=null,downXY=null;
cv.addEventListener('pointerdown',e=>{downXY=[e.clientX,e.clientY];if(followV){followV=null;const c=document.getElementById('vehCard');if(c)c.querySelector('.fl').textContent='Seguir'}});
cv.addEventListener('pointerup',e=>{
  if(!downXY||Math.hypot(e.clientX-downXY[0],e.clientY-downXY[1])>5)return;
  const r=cv.getBoundingClientRect();mouse.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
  ray.setFromCamera(mouse,camera);
  if(showVehicles){const vh=ray.intersectObjects(vehicles.map(v=>v.g),true);if(vh.length){let o=vh[0].object;while(o&&!o.userData.veh)o=o.parent;if(o){showVehicle(o.userData.veh);return}}}
  const hits=ray.intersectObjects(assetRoot.children,true);
  for(const h of hits){if(!h.object.visible)continue;let o=h.object,vis=true;while(o){if(!o.visible){vis=false;break}o=o.parent}if(!vis)continue;
    const a=h.object.userData.asset;if(!a)continue;
    if(explode.asset===a&&h.object.userData.part)selectPart(h.object.userData.part);else selectAsset(a,true);return}
  /* sin impacto exacto: activo más cercano en pantalla (objetos lejanos son diminutos) */
  let best=null,bd=26;const px=e.clientX-r.left,py=e.clientY-r.top;
  for(const a of ALL_ASSETS){if(!a.obj||!a.obj.visible)continue;const v=new THREE.Vector3(a.obj.position.x,a.obj.position.y+6,a.obj.position.z).project(camera);if(v.z>1)continue;
    const d=Math.hypot((v.x*0.5+0.5)*r.width-px,(-v.y*0.5+0.5)*r.height-py);if(d<bd){bd=d;best=a}}
  if(best)selectAsset(best,true);
});
function selectAsset(a,fly){
  if(explode.asset&&explode.asset!==a){explode.target=0;}
  selA=a;selP=null;sparkTag=null;updateBox();
  renderPanel();
  /* teléfono vertical: llevar siempre la vista al inicio de la ficha del activo */
  if(a&&window.matchMedia&&window.matchMedia('(max-width:760px) and (orientation:portrait)').matches&&!(typeof tourI!=='undefined'&&tourI>=0)){
    requestAnimationFrame(()=>{const r=document.getElementById('right'),t=document.getElementById('top'),p=document.getElementById('panel');if(!r)return;if(p)p.scrollTop=0;r.scrollTop=0;
      const y=r.getBoundingClientRect().top+window.scrollY-((t&&t.offsetHeight)||48)-6;window.scrollTo({top:Math.max(0,y),behavior:'smooth'})})}
  if(fly)flyToAsset(a);
}
function selectPart(p){selP=p;highlightPart(p);renderPanel()}
let hlMats=[];
function highlightPart(p){hlMats.forEach(m=>{m.emissive.setHex(m.userData.emi||0);m.emissiveIntensity=m.userData.emiI||0});hlMats=[];
  if(!p)return;p.obj.traverse(o=>{if(o.material&&o.material.emissive){const m=o.material;m.userData.emi=m.emissive.getHex();m.userData.emiI=m.emissiveIntensity;m.emissive.setHex(0x2a6df4);m.emissiveIntensity=0.7;hlMats.push(m)}})}
function updateBox(){
  if(boxHelper){scene.remove(boxHelper);boxHelper=null}
  if(selA){boxHelper=new THREE.Box3Helper(new THREE.Box3().setFromObject(selA.obj),0x58a6ff);scene.add(boxHelper)}
}
function flyToAsset(a){
  const b=new THREE.Box3().setFromObject(a.obj);const c=b.getCenter(new THREE.Vector3());const s=b.getSize(new THREE.Vector3());
  const rad=Math.max(s.x,s.y,s.z,8);
  const dir=new THREE.Vector3(-0.6,0.5,0.8).normalize();
  const pp=c.clone().addScaledVector(dir,rad*1.9+8);pp.y=Math.max(pp.y,heightAt(pp.x,pp.z)+6);flyTo(pp,c,1.4);
}
let fly=null;
function flyTo(pos,tgt,dur){fly={p0:camera.position.clone(),t0:controls.target.clone(),p1:pos.clone(),t1:tgt.clone(),k:0,dur:dur||2}}
function easeIO(t){return t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2}
