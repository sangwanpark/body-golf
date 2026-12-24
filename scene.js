// 골프장, 골퍼, 카메라. 풍경은 "드라이버 구질 3D"의 코드를 이어받았다. (three.js r128)
function makeScene(box,opt={}){
const D=Math.PI/180,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),col=h=>new T.Color(h).convertSRGBToLinear();
const std=(c,o)=>new T.MeshStandardMaterial({color:col(c),roughness:.7,...o}),flat=(c,o)=>new T.MeshBasicMaterial({color:col(c),toneMapped:false,...o});
// ---- 무작위와 노이즈 (항상 같은 풍경이 나오도록 고정)
let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,rr=(a,b)=>a+(b-a)*rnd(),HT=[...Array(4096)].map(rnd);
const hs=(x,y)=>HT[((x*73)^(y*179))&4095],sm=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),step=(a,b,x)=>sm(cl((x-a)/(b-a)));
const ns=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=sm(x-i),v=sm(y-j);return mix(mix(hs(i,j),hs(i+1,j),u),mix(hs(i,j+1),hs(i+1,j+1),u),v)};
const fbm=(x,y,o)=>{let s=0,a=.5;for(;o--;a/=2,x=x*2.03+17,y=y*2.03+9)s+=a*ns(x,y);return s};
const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
const tex=(c,o)=>Object.assign(new T.CanvasTexture(c),{encoding:T.sRGBEncoding,anisotropy:8,...o});
// ---- 하늘
const skyC=canvas(1024,512,(g,w,h)=>{const d=g.createImageData(w,h);for(let j=0;j<h;j++){const e=(.5-j/h)*Math.PI,up=Math.max(0,Math.sin(e));for(let i=0;i<w;i++){const k=(j*w+i)*4;let r,G,b;
 if(e<=0){const t=cl(-e*2);r=mix(150,46,t);G=mix(172,70,t);b=mix(130,30,t)}
 else{const t=Math.pow(up,.55);r=mix(208,52,t);G=mix(221,98,t);b=mix(230,160,t);const a=i/w*2*Math.PI,q=2.1/(up+.13),n=fbm(Math.cos(a)*q+40,Math.sin(a)*q+40,6),n2=fbm(Math.cos(a)*q+40.35,Math.sin(a)*q+40.25,4),c=step(.53,.70,n)*step(.015,.09,up)*(1-.86*step(.16,.42,up)),l=cl(.78+(n-n2)*2.4,.62,1.04);r=mix(r,250*l,c);G=mix(G,251*l,c);b=mix(b,255*Math.min(1,l+.05),c)}
 d.data.set([r,G,b,255],k)}}g.putImageData(d,0,0)});
// ---- 잔디 타일
const grassC=canvas(512,512,(g,w)=>{g.fillStyle='#5c7f38';g.fillRect(0,0,w,w);g.lineCap='round';for(let i=0;i<15000;i++){const x=rnd()*w,y=rnd()*w,a=rr(-2.6,-.5),l=rr(5,15),t=rnd();g.strokeStyle=`rgba(${mix(44,150,t)|0},${mix(72,178,t)|0},${mix(24,78,t)|0},.55)`;g.lineWidth=rr(.8,2);for(const ox of x>w-16?[0,-w]:[0])for(const oy of y<16?[0,w]:[0]){g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);g.stroke()}}});
const RW=T.RepeatWrapping,tile=()=>tex(grassC,{wrapS:RW,wrapT:RW});
// 카드의 뒷면도 앞면처럼 밝게
const soft=(m,extra)=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;')};return m};
const mesh=(s,g,m,x=0,y=0,z=0,sh=1)=>{const e=new T.Mesh(g,m);e.position.set(x,y,z);e.castShadow=e.receiveShadow=!!sh;s.add(e);return e};
const limb=(s,a,b,r1,r2,m)=>{const e=mesh(s,new T.CylinderGeometry(r2,r1,a.distanceTo(b),14),m);e.position.copy(a).lerp(b,.5);e.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());for(const[p,r]of[[a,r1],[b,r2]])mesh(s,new T.SphereGeometry(r,14,10),m,p.x,p.y,p.z);return e};
// ---- 풀잎
function tufts(s,n,place,o={}){const P=[],C=[],N=[];for(let b=0;b<7;b++){const a=rnd()*6.28,x=rr(-.09,.09),z=rr(-.09,.09),w=.013,lx=rr(-.07,.07),lz=rr(-.07,.07),h=rr(.6,1),c=Math.cos(a)*w,d=Math.sin(a)*w;P.push(x-c,0,z-d,x+c,0,z+d,x+lx,h*.2,z+lz);for(let k=0;k<3;k++){N.push(lx*2,1,lz*2);const t=k==2?1:.38;C.push(t,t,t)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));
 const m=new T.InstancedMesh(g,soft(new T.MeshStandardMaterial({vertexColors:true,side:2,roughness:.75,envMapIntensity:.5})),n),d=new T.Object3D(),c=new T.Color();
 for(let i=0;i<n;i++){const[x,y,z,k]=place();d.position.set(x,y,z);d.rotation.y=rnd()*6.28;d.scale.set(k,k*rr(.7,1.15),k);d.updateMatrix();m.setMatrixAt(i,d.matrix);const t=rnd();m.setColorAt(i,c.setRGB(mix(.09,.2,t)*(o.b||1),mix(.2,.33,t)*(o.b||1),mix(.03,.06,t)*(o.b||1)))}
 m.receiveShadow=true;m.frustumCulled=false;s.add(m);return m}
// ---- 나무
const leafC=canvas(256,256,g=>{for(let i=0;i<330;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*108,t=rnd()*.7+i/330*.3;g.save();g.translate(128+Math.cos(a)*r,128+Math.sin(a)*r);g.rotate(rnd()*6.28);g.fillStyle=`rgb(${mix(70,160,t)|0},${mix(92,176,t)|0},${mix(48,92,t)|0})`;g.beginPath();g.ellipse(0,0,rr(7,13),rr(3,5.5),0,0,7);g.fill();g.restore()}});
function treeGeo(pine){const P=[],N=[],U=[],C=[],I=[],q=new T.Quaternion(),blobs=pine?null:[[0,7,0,3.4],[2.2,6,.8,2.5],[-2.1,6.2,-.6,2.6],[.4,6,-2.3,2.4],[-.5,5.8,2.2,2.4],[.6,9.2,.2,2.4]];
 const n=pine?120:130;for(let i=0;i<n;i++){const u=V(rr(-1,1),rr(-1,1),rr(-1,1)).normalize();let p,nm,s;
  if(pine){const t=Math.pow(i/n,.8),a=i*2.4,r=(1-t)*2.7*rr(.7,1.05)+.1;p=V(Math.cos(a)*r,1.6+t*10.5,Math.sin(a)*r);nm=V(Math.cos(a),.55,Math.sin(a)).normalize();s=mix(1.35,.55,t);u.copy(nm).add(V(rr(-.5,.5),rr(.2,.9),rr(-.5,.5))).normalize()}
  else{const b=blobs[i%6];p=u.clone().multiplyScalar(b[3]*rr(.72,1)).add(V(b[0],b[1],b[2]));nm=p.clone().sub(V(0,6,0)).normalize().add(V(0,.25,0)).normalize();s=rr(1.1,1.7);u.add(V(rr(-.7,.7),rr(-.7,.7),rr(-.7,.7))).normalize()}
  q.setFromUnitVectors(V(0,0,1),u);const sh=pine?mix(.5,1.05,i/n)*rr(.7,1.1):cl(.35+(p.y-3)/8,.35,1.05)*rr(.75,1.1),k=P.length/3;
  for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const v=V(x*s,y*s,0).applyQuaternion(q).add(p);P.push(v.x,v.y,v.z);N.push(nm.x,nm.y,nm.z);U.push((x+1)/2,(y+1)/2);C.push(sh,sh,sh)}I.push(k,k+1,k+2,k,k+2,k+3)}
 const g=new T.BufferGeometry();[['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]].forEach(([a,b,c])=>g.setAttribute(a,new T.Float32BufferAttribute(b,c)));g.setIndex(I);return g}
const TG=[treeGeo(0),treeGeo(1)];
function trees(s,list,shadow){const lt=tex(leafC);for(const pine of[0,1]){const L=list.filter(t=>t[4]==pine),n=L.length,m=new T.InstancedMesh(TG[pine],soft(new T.MeshStandardMaterial({map:lt,alphaTest:.4,vertexColors:true,side:2,roughness:.9,envMapIntensity:.45})),n),tr=new T.InstancedMesh(new T.CylinderGeometry(.14,.34,6,8),std(0x5b4634,{roughness:1}),n),d=new T.Object3D(),c=new T.Color();
 m.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:lt,alphaTest:.4,side:2});
 L.forEach(([x,y,z,k],i)=>{d.position.set(x,y,z);d.rotation.y=rnd()*6.28;d.scale.set(k,k*rr(.9,1.15),k);d.updateMatrix();m.setMatrixAt(i,d.matrix);d.position.y+=2.6*k;d.updateMatrix();tr.setMatrixAt(i,d.matrix);const t=rnd();m.setColorAt(i,pine?c.setRGB(mix(.34,.5,t),mix(.5,.66,t),mix(.4,.45,t)):c.setRGB(mix(.55,1,t),mix(.72,.95,t),mix(.4,.55,t)))});
 m.castShadow=tr.castShadow=m.receiveShadow=!!shadow;m.frustumCulled=tr.frustumCulled=false;s.add(m,tr)}}
// ---- 화면
const cv=box.querySelector('canvas'),r=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'}),s=new T.Scene(),c=new T.PerspectiveCamera(46,1,.2,3000);
let dpr=Math.min(2,devicePixelRatio||1);r.setPixelRatio(dpr);r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.04;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
const HAZE=0xc3d2dc,SUN=V(-.80,.52,-.10).normalize();
{const st=tex(skyC),pm=new T.PMREMGenerator(r);s.environment=pm.fromEquirectangular(st).texture;
 var dome=new T.Mesh(new T.SphereGeometry(2700,48,32),new T.MeshBasicMaterial({map:st,side:1,fog:false,depthWrite:false,toneMapped:false}));dome.rotation.y=2.2;dome.renderOrder=-9;s.add(dome);
 // 늦은 오후의 낮은 해: 왼쪽 소나무 그림자가 페어웨이를 가로지른다
 const l=new T.DirectionalLight(col(0xffe6bf),2.85);l.target.position.set(0,0,-118);l.position.copy(l.target.position).addScaledVector(SUN,270);l.castShadow=true;const k=l.shadow.camera;k.left=-165;k.right=165;k.bottom=-85;k.top=85;k.near=1;k.far=560;l.shadow.mapSize.set(opt.lite?2048:4096,2048);l.shadow.bias=-.0006;l.shadow.normalBias=.12;s.add(l,l.target,new T.HemisphereLight(col(0xbcd6f2),col(0x3f5a2a),.5))}
const F={s,r};s.fog=new T.Fog(col(HAZE),240,1250);r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
// ==== 코스: 키 큰 소나무 사이의 좁은 티샷 통로, 진달래, 흰 모래 벙커 ====
const lerpZ=(z,P)=>{if(z>=P[0][0])return P[0][1];for(let i=1;i<P.length;i++)if(z>=P[i][0]){const[a,b]=P[i-1],[c,d]=P[i];return mix(b,d,(z-a)/(c-a))}return P[P.length-1][1]};
const rope=z=>lerpZ(z,[[12,9],[-4,9.6],[-40,17],[-75,23.5],[-120,26]]),edge=z=>lerpZ(z,[[12,17],[-10,19],[-60,27],[-110,32],[-165,40],[-300,44]]);
const gy=(x,z)=>{const a=Math.abs(x),e=Math.max(step(52,100,a),step(284,352,-z),step(50,90,z)),n=fbm(x/70+9,z/70+9,3);return 1.5*step(.5,9,a-rope(z)-.6)*step(-140,-95,z)+e*(n*12-1)+step(330,700,Math.max(-z,a))*(12+fbm(x/170+3,z/170+3,3)*80)};
const courseC=canvas(1024,1400,(g,w,h)=>{const X=x=>(x+150)/300*w,Z=z=>(60-z)/410*h;g.fillStyle='#3f6726';g.fillRect(0,0,w,h);
 // 나무 밑에는 솔잎이 깔린다
 for(const s of[-1,1]){g.beginPath();g.moveTo(X(s*150),0);for(let z=60;z>=-350;z-=4)g.lineTo(X(s*(edge(z)-1+2.4*Math.sin(z/9+s)+1.6*Math.sin(z/4.3))),Z(z));g.lineTo(X(s*150),h);g.closePath();g.fillStyle='#6e5334';g.fill()}
 for(let i=0;i<1500;i++){const x=rnd()*w,y=rnd()*h,q=rr(8,42),mx=Math.abs(x/w*300-150),mz=60-y/h*410,st=mx>edge(mz)+3;if(x<q||y<q||x>w-q||y>h-q)continue;const a=g.createRadialGradient(x,y,0,x,y,q),c=st?(rnd()>.5?'128,92,56':'62,52,30'):(rnd()>.5?'84,122,46':'38,70,24');a.addColorStop(0,`rgba(${c},.34)`);a.addColorStop(1,`rgba(${c},0)`);g.fillStyle=a;g.fillRect(x-q,y-q,2*q,2*q)}
 const hw=(z,s)=>z>-28?lerpZ(z,[[10,6],[-28,17]]):19+(s<0?3*Math.sin(z/24):3.4*Math.sin(z/29+2))*step(-28,-50,z);
 const fw=(p,c)=>{g.beginPath();for(let z=10;z>=-234;z-=3)g.lineTo(X(-(hw(z,-1)+p)),Z(z));for(let z=-234;z<=10;z+=3)g.lineTo(X(hw(z,1)+p),Z(z));g.closePath();g.fillStyle=g.strokeStyle=c;g.lineJoin='round';g.lineWidth=14;g.stroke();g.fill()};fw(2.6,'#4d7a2d');fw(0,'#5d8f33');
 g.save();g.clip();for(let i=0;i<22;i++){g.fillStyle=i%2?'rgba(28,62,10,.13)':'rgba(214,236,120,.08)';g.fillRect(0,Z(10-i*12),w,12/410*h)}g.fillStyle='rgba(28,62,10,.13)';for(let i=-4;i<4;i++)if(i%2)g.fillRect(X(i*6),0,6/300*w,h);g.restore();
 const el=(x,z,a,b,c,ro=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(X(x),Z(z),a/300*w,b/410*h,ro,0,7);g.fill()};
 el(0,-250,21,19,'#54872f');el(0,-250,16,14,'#6fa840');for(const[x,z,a,b,q]of[[-25,-234,7,4,.5],[24,-239,6,8,.2],[31,-160,5,9,-.2],[-33,-122,5,8,.2]]){for(const[u,v,k]of[[0,0,1],[a*.55,-b*.35,.62],[-a*.5,b*.4,.6]])el(x+u,z+v,(a+1)*k,(b+1)*k,'#355a20',q);for(const[u,v,k]of[[0,0,1],[a*.55,-b*.35,.62],[-a*.5,b*.4,.6]])el(x+u,z+v,a*k,b*k,'#f4f0e6',q)}
 g.fillStyle='#55872f';g.fillRect(X(-5.5),Z(8),11/300*w,16/410*h);g.fillStyle='rgba(255,255,255,.4)';for(const d of[50,100,150,200])g.fillRect(X(-20),Z(-d),40/300*w,1.6);});
{const g=new T.PlaneGeometry(2,2,...(opt.lite?[118,118]:[170,170]));g.rotateX(-Math.PI/2);const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getZ(i),x=750*Math.sign(a)*Math.pow(Math.abs(a),1.9),z=-150+Math.sign(b)*Math.pow(Math.abs(b),1.35)*(b<0?950:560);p.setXYZ(i,x,gy(x,z),z);u.setXY(i,(x+150)/300,1-(60-z)/410)}g.computeVertexNormals();
 const m=new T.MeshStandardMaterial({map:tex(courseC),roughness:.95,envMapIntensity:.5}),dt=tile();m.onBeforeCompile=s=>{s.uniforms.dt={value:dt};s.fragmentShader='uniform sampler2D dt;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nvec2 q=vUv*vec2(300.,410.);vec3 g1=texture2D(dt,q/4.).rgb,g2=texture2D(dt,q.yx/23.).rgb,g3=texture2D(dt,q/97.).rgb;float l=(g1.g*.5+g2.g*.3+g3.g*.2)/.5;float wh=step(.55,diffuseColor.b);diffuseColor.rgb*=mix(clamp(l*l*1.05,.4,1.7),1.,wh);')};mesh(s,g,m).castShadow=false}
// ---- 도형 합치기
function merge(L){const P=[],N=[],C=[],U=[];for(const[g0,m,sh=1]of L){const g=(g0.index?g0.toNonIndexed():g0.clone());if(m)g.applyMatrix4(m);const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(sh,sh,sh);U.push(0,0)}}const g=new T.BufferGeometry();for(const[k,a,n]of[['position',P,3],['normal',N,3],['color',C,3],['uv',U,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));return g}
const mv=(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz)),rod=(a,b,r1,r2,n=6)=>{const d=b.clone().sub(a),g=new T.CylinderGeometry(r2,r1,d.length(),n,1,true);return[g,new T.Matrix4().compose(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1))]};
const inst=(g,m,L,o={})=>{const e=new T.InstancedMesh(g,m,L.length),d=new T.Object3D(),c=new T.Color();L.forEach((q,i)=>{d.position.set(q[0],q[1],q[2]);d.rotation.set(0,q[4]||0,q[6]||0);d.scale.set(q[3],q[3]*(q[7]||1),q[3]);d.updateMatrix();e.setMatrixAt(i,d.matrix);if(q[5])e.setColorAt(i,Array.isArray(q[5])?c.setRGB(...q[5]):c.set(q[5]).convertSRGBToLinear())});e.castShadow=o.cast!==false;e.receiveShadow=o.recv!==false;e.frustumCulled=false;if(o.map)e.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:o.map,alphaTest:.4,side:2});s.add(e);return e};
// ---- 왕솔나무: 길게 뻗은 맨 줄기 위에 솔잎 뭉치
const needleC=canvas(256,256,g=>{g.lineCap='round';for(let i=0;i<21;i++){const a=rnd()*6.28,q=Math.sqrt(rnd())*82,x=128+Math.cos(a)*q,y=128+Math.sin(a)*q,t0=i/21;for(let j=0;j<40;j++){const b=rnd()*6.28,l=rr(20,46),t=cl(t0*.6+rnd()*.5);g.strokeStyle=`rgb(${mix(44,142,t)|0},${mix(66,156,t)|0},${mix(30,66,t)|0})`;g.lineWidth=rr(1.5,2.5);g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(b)*l,y+Math.sin(b)*l);g.stroke()}}});
function pine(H){const P=[],N=[],U=[],C=[],q=new T.Quaternion(),bend=rr(-.9,.9),bz=rr(-.7,.7),at=t=>V(bend*Math.sin(t*2.6),H*t,bz*Math.sin(t*2.1)),W=[];for(let i=0;i<7;i++)W.push(rod(at(i/7),at((i+1)/7),mix(.46,.12,i/7)*(i?1:1.18),mix(.46,.12,(i+1)/7),8));
 const n=13;for(let b=0;b<n;b++){const t=b/(n-1),a=b*2.4+rr(-.3,.3),y=.56+.43*t,ra=(1-t*.86)*rr(2.6,4.9)*(b<3?.85:1),c=at(y).add(V(Math.cos(a)*ra,rr(-.3,1.1),Math.sin(a)*ra)),R=rr(1.5,2.3)*(1-t*.22);W.push(rod(at(y-.045),c,.10,.03,4));
  for(let k=0;k<13;k++){const u=V(rr(-1,1),rr(-1,1),rr(-1,1)).normalize(),p=V(u.x*R*1.15,u.y*R*.62,u.z*R*1.15).multiplyScalar(rr(.55,1)).add(c),nm=u.clone().add(V(0,.55,0)).normalize();u.add(V(rr(-.8,.8),rr(-.3,1.2),rr(-.8,.8))).normalize();q.setFromUnitVectors(V(0,0,1),u);const z=rr(1.05,1.6),sh=cl(.70+(p.y-c.y)/R*.42,.34,1.08)*rr(.82,1.1);
   const vs=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>[V(x*z,y*z,0).applyQuaternion(q).add(p),(x+1)/2,(y+1)/2]);for(const i of[0,1,2,0,2,3]){const[v,uu,vv]=vs[i];P.push(v.x,v.y,v.z);N.push(nm.x,nm.y,nm.z);U.push(uu,vv);C.push(sh,sh,sh)}}}
 const g=new T.BufferGeometry();for(const[k,a,m]of[['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,m));return[g,merge(W)]}
{const nt=tex(needleC),nm=soft(new T.MeshStandardMaterial({map:nt,alphaTest:.4,vertexColors:true,side:2,roughness:.85,envMapIntensity:.5})),bark=std(0x7a5640,{roughness:1}),K=[pine(27),pine(30),pine(25)],L=[[],[],[]];
 const add=(x,z,k)=>{const i=rnd()*3|0,t=rnd();L[i].push([x,gy(x,z)-.3,z,k,rnd()*6.28,[mix(.72,1.05,t),mix(.80,1.05,t),mix(.62,.8,t)],rr(-.03,.03),rr(.92,1.12)])};
 for(const s of[-1,1])for(let z=16;z>-292;z-=rr(6,12.5)){if(s<0&&z>-7&&rnd()<.7)continue;add(s*(edge(z)+rr(.5,5)),z,rr(.86,1.12));if(rnd()<.62)add(s*(edge(z)+rr(7,17)),z+rr(-3,3),rr(.85,1.15))}
 for(let i=0;i<(opt.lite?70:130);i++){const a=rr(-1.1,1.1),d=rr(300,470),x=Math.sin(a)*d,z=-Math.cos(a)*d;if(Math.abs(x)<70&&z>-306)continue;add(x,z,rr(.9,1.25))}
 L.forEach((l,i)=>{inst(K[i][0],nm,l,{map:nt});inst(K[i][1],bark,l.map(q=>[...q.slice(0,5),[mix(.8,1.1,rnd()),.95,.9],q[6],q[7]]))})}
// 아래층의 활엽수와 먼 숲
{const L=[];for(const s of[-1,1])for(let z=8;z>-285;z-=rr(5,10))if(!(s<0&&z>-10))L.push([s*(edge(z)+rr(6,13)),0,z,rr(.7,1.25),0]);for(let i=0;i<(opt.lite?125:320);i++){const a=rr(-1.3,1.3),d=rr(296,560),x=Math.sin(a)*d,z=-Math.cos(a)*d;if(Math.abs(x)<60&&z>-304)continue;L.push([x,0,z,rr(1.4,2.5),rnd()<.3?1:0])}for(let i=0;i<(opt.lite?50:90);i++){const s=i%2?1:-1;L.push([s*rr(58,105),0,rr(-290,30),rr(1.3,2),0])}trees(s,L.map(q=>[q[0],gy(q[0],q[2])-.4,...q.slice(2)]),1)}
// ---- 진달래: 자홍, 분홍, 흰색 덤불
{const G0=(()=>{const P=[],N=[],U=[],C=[],q=new T.Quaternion();for(let i=0;i<40;i++){const a=i*2.4,y=Math.pow(rnd(),.8),e=Math.sqrt(1-y*y*.9),u=V(Math.cos(a)*e,y*.95+.08,Math.sin(a)*e),p=V(u.x,u.y*.85,u.z).multiplyScalar(rr(.72,.95));q.setFromUnitVectors(V(0,0,1),u.clone().add(V(rr(-.5,.5),rr(-.2,.6),rr(-.5,.5))).normalize());const z=.42,sh=.55+.5*y,vs=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>[V(x*z,y*z,0).applyQuaternion(q).add(p),(x+1)/2,(y+1)/2]);for(const k of[0,1,2,0,2,3]){const[v,uu,vv]=vs[k];P.push(v.x,v.y,v.z);N.push(u.x,u.y,u.z);U.push(uu,vv);C.push(sh,sh,sh)}}const g=new T.BufferGeometry();for(const[k,a,m]of[['position',P,3],['normal',N,3],['uv',U,2],['color',C,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,m));return g})();
 const cols=[['#c2185b','#e23b86'],['#e986ae','#f7b9d0'],['#efe9ee','#ffffff']];cols.forEach((c2,ci)=>{const t=tex(canvas(128,128,g=>{for(let i=0;i<230;i++){const a=rnd()*6.28,q=Math.sqrt(rnd())*54,x=64+Math.cos(a)*q,y=64+Math.sin(a)*q,fl=i>70&&rnd()<.78;g.fillStyle=fl?c2[rnd()*2|0]:`rgb(${rr(34,70)|0},${rr(70,112)|0},${rr(28,44)|0})`;g.beginPath();g.ellipse(x,y,fl?rr(3.5,6):rr(4,7),fl?rr(3,5):rr(2,3),rnd()*3,0,7);g.fill()}})),L=[];
  const put=(x,z,k)=>L.push([x,gy(x,z)-.1,z,k,rnd()*6.28,[rr(.85,1.1),rr(.85,1.05),rr(.85,1.05)],0,rr(.8,1.1)]);
  for(const s of[-1,1])for(let z=-12-ci*9;z>-262;z-=27)for(let i=0;i<6;i++){const zz=z+rr(-5,5);put(s*(edge(zz)+rr(-1.2,3)),zz,rr(1,2.1))}
  for(let i=0;i<30;i++){const a=rr(-1.15,1.15)+(ci-1)*.25,d=rr(26,33);put(Math.sin(a)*d*1.35,-250-Math.cos(a)*d,rr(1.2,2.4))}
  inst(G0,soft(new T.MeshStandardMaterial({map:t,alphaTest:.4,vertexColors:true,side:2,roughness:.8,envMapIntensity:.5})),L,{map:t})})}
// ---- 숲 사이의 초록색 중계탑
for(const[x,z,h]of[[27.5,-64,7.5],[-31,-118,8.5]]){const g=std(0x17523a,{roughness:.8}),y=gy(x,z);for(const a of[-1.1,1.1])for(const b of[-1.1,1.1])mesh(s,new T.CylinderGeometry(.07,.07,h+2.2,6),g,x+a,y+(h+2.2)/2,z+b);mesh(s,new T.BoxGeometry(2.7,1.05,2.7),g,x,y+h+.3,z);mesh(s,new T.BoxGeometry(3.0,.14,3.0),g,x,y+h+2.25,z)}
tufts(s,opt.lite?1500:5000,()=>{const q=rnd()<.5?-1:1,z=16-rnd()*110,x=q*(edge(z)-rr(.5,6));return[x,gy(x,z)-.04,z,rr(.5,1.15)]},{b:.75});
for(const x of[-4,4])mesh(s,new T.SphereGeometry(.075,18,12),std(0xf3f0e6),x*.62,.06,-.2);
{mesh(s,new T.CylinderGeometry(.13,.13,15,8),std(0xf5f5f0),0,7.5,-250);const g=new T.PlaneGeometry(7,4.4,16,4),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+3.5;p.setZ(i,Math.sin(x*1.1)*.16*x)}g.computeVertexNormals();mesh(s,g,std(0xffd21f,{side:2}),3.6,12.6,-250)}
const MX=320,RS=10;
// 땅에 붙는 얇은 선
function rib(s,c,w,o){const g=new T.BufferGeometry(),ix=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array(MX*6),3));for(let i=0;i<MX-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);const m=new T.Mesh(g,flat(c,{side:2,fog:false,depthTest:false,transparent:true,...o}));m.frustumCulled=false;m.w=w;s.add(m);return m}
// 입체 관: 거리에 맞춰 굵기를 유지하고 빛을 받음
function tube(s,c,w,op=1){const g=new T.BufferGeometry(),ix=[];for(const a of['position','normal'])g.setAttribute(a,new T.BufferAttribute(new Float32Array(MX*RS*3),3));for(let i=0;i<MX-1;i++)for(let j=0;j<RS;j++){const a=i*RS+j,b=i*RS+(j+1)%RS;ix.push(a,b,a+RS,b,b+RS,a+RS)}g.setIndex(ix);
 const m=new T.Mesh(g,std(c,{side:2,roughness:.3,emissive:col(c),emissiveIntensity:.3,fog:false,transparent:op<1,opacity:op})),k=new T.Mesh(g,flat(c,{side:2,fog:false,transparent:true,opacity:.35*op,depthFunc:T.GreaterDepth,depthWrite:false}));m.frustumCulled=k.frustumCulled=false;m.w=w;m.add(k);s.add(m);return m}
const _p=V(),_q=V(),_d=V(),_b=V();
function fill(m,P,c,H){const A=m.geometry.attributes,a=A.position,N=A.normal,n=Math.min(MX,P.length),k=2*Math.tan(c.fov*D/2)/H*m.w/2;for(let i=0;i<n;i++){_p.set(...P[i]);const s=P[Math.max(0,i-1)],e=P[Math.min(n-1,i+1)];_d.set(e[0]-s[0],e[1]-s[1],e[2]-s[2]).normalize();_q.copy(c.position).sub(_p);const R=_q.length()*k;_b.crossVectors(_d,_q).normalize();
  if(!N){a.setXYZ(i*2,_p.x+_b.x*R,_p.y+_b.y*R,_p.z+_b.z*R);a.setXYZ(i*2+1,_p.x-_b.x*R,_p.y-_b.y*R,_p.z-_b.z*R);continue}
  _q.crossVectors(_b,_d);for(let j=0;j<RS;j++){const t=j/RS*6.28319,C=Math.cos(t),S=Math.sin(t),x=_b.x*C+_q.x*S,y=_b.y*C+_q.y*S,z=_b.z*C+_q.z*S;a.setXYZ(i*RS+j,_p.x+x*R,_p.y+y*R,_p.z+z*R);N.setXYZ(i*RS+j,x,y,z)}}
 a.needsUpdate=true;if(N)N.needsUpdate=true;m.geometry.setDrawRange(0,Math.max(0,(n-1)*(N?RS*6:6)))}
// ---- 골퍼 (golfer.js)
const golfer=new T.Group(),shade=new T.Group();s.add(golfer,shade);shade.matrixAutoUpdate=false;
const shM=new T.MeshBasicMaterial({color:0x14240a,transparent:true,opacity:.5,fog:false,depthWrite:false,stencilWrite:true,stencilRef:1,stencilFunc:T.NotEqualStencilFunc,stencilZPass:T.ReplaceStencilOp,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:2});
const G=makeGolfer(golfer,shade,shM,std);let theta=0,flip=1;const pose=t=>{theta=t;G.pose(t)};
// 해 방향으로 바닥에 눌러 만든 그림자
const shear=new T.Matrix4().set(1,1.54,0,0, 0,0,0,.012, 0,.19,1,0, 0,0,0,1);
let turn=0;function stand(){golfer.scale.x=flip;golfer.rotation.y=-turn*D;golfer.updateMatrix();shade.matrix.copy(shear).multiply(golfer.matrix);shade.matrixWorldNeedsUpdate=true}
function setLefty(l){flip=l?-1:1;stand()}
setLefty(false);pose(0);
// 티샷 자리: 깎은 잔디 매트와 짧은 풀
tufts(s,opt.lite?1700:5200,()=>{const a=rnd()*6.28,q=3.2+Math.pow(rnd(),.7)*13;const x=Math.cos(a)*q*.8,z=Math.sin(a)*q;return Math.abs(x)<3.6&&z>-7&&z<8?[0,-9,0,.01]:[x,-.02,z,rr(.35,.75)]},{b:.72});
{const m=std(0xf4e9cf);mesh(s,new T.CylinderGeometry(.007,.004,.035,8),m,0,.012,0,0)}
// ---- 궤적과 공
const MXW=tube(s,0xff4a12,6.5),ghosts=Array.from({length:10},()=>tube(s,0xf4f4f0,2.6,.75)),shL=rib(s,0x0a1205,4,{opacity:.4});
const ball=mesh(s,new T.SphereGeometry(1,24,16),std(0xffffff,{roughness:.3,emissive:col(0xffffff),emissiveIntensity:.18,fog:false}),0,.045,0,0),ballSh=mesh(s,new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x14240a,transparent:true,opacity:.45,fog:false,depthWrite:false}),0,.015,0,0);ballSh.rotation.x=-Math.PI/2;
const ring=mesh(s,new T.RingGeometry(.72,1,44),flat(0xff4a12,{side:2,depthTest:false,transparent:true}),0,.1,0,0);ring.rotation.x=-Math.PI/2;ring.visible=false;
// 스윙 궤적 잔상
const TR=26,trG=new T.BufferGeometry(),trP=new T.BufferAttribute(new Float32Array(TR*6),3),trC=new T.BufferAttribute(new Float32Array(TR*6),3);{const ix=[];for(let i=0;i<TR-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);trG.setAttribute('position',trP);trG.setAttribute('color',trC);trG.setIndex(ix)}
const trail=new T.Mesh(trG,new T.MeshBasicMaterial({vertexColors:true,side:2,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));trail.frustumCulled=false;trail.visible=false;golfer.add(trail);
function sweep(from,to){const n=TR,keep=theta;if(Math.abs(to-from)<4){trail.visible=false;return}for(let i=0;i<n;i++){const k=i/(n-1);const[p,q]=G.arcPoint(Math.max(-190,Math.min(165,from+(to-from)*k)));trP.setXYZ(i*2,p.x,p.y,p.z);trP.setXYZ(i*2+1,q.x,q.y,q.z);const b=k*k*.55;trC.setXYZ(i*2,b,b*.95,b*.8);trC.setXYZ(i*2+1,0,0,0)}trP.needsUpdate=trC.needsUpdate=true;trail.visible=true}
// ---- 이름표
const labs=[];function label(k,txt,pos){const e=document.createElement('div');e.className='t '+k;e.textContent=txt;box.append(e);const l={e,pos:V(...pos),off:false,g:k=='g'};labs.push(l);return l}
for(const d of[100,150,200])label('g',d+'m',[21,0,-d]);const flagL=label('','250m',[0,18,-250]),endL=label('f','',[0,0,0]);endL.off=true;
function placeLabels(){const W=box.clientWidth,H=box.clientHeight,used=[];for(const l of[...labs].sort((a,b)=>a.g-b.g)){const q=l.pos.clone().project(c),hid=l.off||q.z>1||Math.abs(q.x)>1||Math.abs(q.y)>1;l.e.style.display=hid?'none':'';if(hid)continue;const w=l.e.offsetWidth/2,x=Math.max(w+4,Math.min(W-w-4,(q.x+1)/2*W)),y=(1-q.y)/2*H;if(l.g&&used.some(u=>Math.abs(u[0]-x)<u[2]+w+4&&Math.abs(u[1]-y)<24)){l.e.style.display='none';continue}used.push([x,y,w]);l.e.style.left=x+'px';l.e.style.top=y+'px'}}
// ---- 카메라
const cp3=V(0,2,6),ct=V(0,1,-20);let want=null,aimDeg=0;
function rig(k,p={}){const tall=c.aspect<.8,a=aimDeg*D;let P,L;
 if(k=='home'){P=tall?V(.55*flip,1.25,6.2):V(.6*flip,1.2,4.6);L=tall?V(-2.2*flip,1.0,-6):V((c.aspect>1.2?-5.6:-2.6)*flip,1.1,-6)}
 else if(k=='tee'){P=tall?V(-.2*flip,1.75,6.6):V(.25*flip,1.75,5.2);L=tall?V(-.1*flip,1.2,-14):V(.15*flip,1.3,-20)}
 else if(k=='fly'){const b=p.ball,q=p.end;P=V(b[0]*.72,Math.max(3.4,b[1]*.62+5.5),Math.min(6.4,b[2]+27));L=V(b[0]*.8+q[0]*.2,b[1]*.72+.6,b[2]*.72+q[2]*.28-4)}
 // 폰 가로 화면은 결과 카드가 오른쪽에 뜨므로 공을 왼쪽으로 비켜 보여 준다
 else if(k=='land'){const q=p.end,o=c.aspect>1&&box.clientHeight<=480?6:0;P=V(q[0]*.8+o,11,q[2]+(tall?36:27));L=V(q[0]+o,0,q[2]-7)}
 else{const e=tall?205:150;P=V(0,e,-92);L=V(0,0,-122)}
 if(k=='tee'&&a){const m=new T.Matrix4().makeRotationY(-a);P.applyMatrix4(m);L.applyMatrix4(m)}
 return[P,L]}
function camTo(k,p,snap,rate=2.6){want={v:rig(k,p),k,p,rate};if(snap||calm){cp3.copy(want.v[0]);ct.copy(want.v[1])}}
function stepCam(dt){if(!want)return false;const f=1-Math.exp(-dt*want.rate),d=cp3.distanceTo(want.v[0])+ct.distanceTo(want.v[1]);cp3.lerp(want.v[0],f);ct.lerp(want.v[1],f);return d>.02}
function resize(){const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;r.setPixelRatio(dpr);r.setSize(w,h,false);c.aspect=w/h;c.fov=c.aspect<.8?56:44;c.updateProjectionMatrix();if(want){want.v=rig(want.k,want.p);if(want.k!='fly'){cp3.copy(want.v[0]);ct.copy(want.v[1])}}}
let live=null,liveN=0;
function draw(){c.position.copy(cp3);c.lookAt(ct);c.updateMatrixWorld();dome.position.copy(c.position);const H=box.clientHeight;
 if(live&&liveN>1){MXW.visible=shL.visible=true;const Q=live.slice(0,liveN);fill(MXW,thin(Q),c,H);fill(shL,thin(Q).map(q=>[q[0],.06,q[2]]),c,H)}else MXW.visible=shL.visible=false;
 ghosts.forEach(g=>{if(g.visible)fill(g,g.path,c,H)});
 const d=c.position.distanceTo(ball.position);ball.scale.setScalar(Math.max(.03,d*.0042));ballSh.scale.setScalar(Math.max(.045,d*.004));ballSh.position.set(ball.position.x+ball.position.y*1.54,.02,ball.position.z+ball.position.y*.19);
 if(ring.visible)ring.scale.setScalar(Math.max(1.2,d*.03));r.render(s,c);placeLabels()}
function thin(P){if(P.length<=MX)return P;const n=MX-1,o=[];for(let i=0;i<n;i++)o.push(P[Math.floor(i*(P.length-1)/n)]);o.push(P[P.length-1]);return o}
ghosts.forEach(g=>g.visible=false);
return{pose,sweep,hideSweep(){trail.visible=false},setLefty,camTo,stepCam,draw,look(P,L){want=null;cp3.set(...P);ct.set(...L);draw()},resize,get theta(){return theta},
 aim(a){aimDeg=turn=a;stand()},ball(p){ball.position.set(p[0],Math.max(.045,p[1]+.02),p[2])},live(p,n){live=p;liveN=n},
 mark(p,t){ring.visible=!!p;endL.off=!p;if(p){ring.position.set(p[0],.12,p[2]);endL.pos.set(p[0],0,p[2]);endL.e.textContent=t}},
 ghosts(a){ghosts.forEach((g,i)=>{g.visible=!!a[i];if(a[i])g.path=thin(a[i])})},
 slower(){if(dpr>.9){dpr=Math.max(.8,dpr*.78);resize();return true}return false},get dpr(){return dpr},info:()=>r.info.render};

}
