// 골퍼: 실제 인체 모양의 몸(body.js)을 스윙 각도 하나로 움직인다 (0=어드레스, 음수=백스윙, 양수=팔로스루)
function makeGolfer(golfer,shade,shM,std){
const T=THREE,D=Math.PI/180,U=.107,V=(x,y,z)=>new T.Vector3(x,y,z),sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)},J={};
const raw=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)},B=self.BODY;for(const k in B.j)J[k]=V(...B.j[k]);
// ---- 몸 만들기
const g=new T.BufferGeometry(),n=B.n;{const q=raw(B.pos,Uint16Array),p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=q[i]*B.sc[i%3]+B.lo[i%3];const w=raw(B.sw,Uint8Array),t=raw(B.t,Uint16Array),id=raw(B.id,Uint8Array),a=new Float32Array(n*2);for(let i=0;i<n;i++){a[i*2]=id[i];a[i*2+1]=t[i]/1e4}
 g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(raw(B.idx,Uint16Array),1));g.computeVertexNormals();g.setAttribute('skinIndex',new T.BufferAttribute(raw(B.si,Uint8Array),4));g.setAttribute('skinWeight',new T.BufferAttribute(w,4,true));g.setAttribute('aP',new T.BufferAttribute(a,2))}
const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.7,skinning:true,side:2,envMapIntensity:.75});
mat.onBeforeCompile=s=>{s.vertexShader='attribute vec2 aP;varying vec2 vA;varying vec3 vB;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvA=aP;vB=position;');
 s.fragmentShader=`varying vec2 vA;varying vec3 vB;float gR,gH;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float bd(float a,float b,float x,float e){return smoothstep(a-e,a+e,x)*(1.-smoothstep(b-e,b+e,x));}
vec3 look(){vec3 p=vB;float ax=abs(p.x),y=p.y,z=p.z,t=vA.y;int id=int(vA.x+.5);gR=.7;gH=0.;vec3 c;
 const vec3 SK=vec3(.56,.30,.185),OR=vec3(.78,.055,.012),NV=vec3(.012,.022,.055),WH=vec3(.80,.79,.76);
 if(id==0){gR=.52;c=SK*(.94+.12*n3(p*9.));c=mix(c,c*vec3(1.08,.80,.74),.5*smoothstep(.45,.0,length(vec3(ax-.52,y-15.28,z-1.1)))+.4*smoothstep(.25,.0,length(p-vec3(0.,15.33,1.6))));
  float lip=bd(14.90,15.06,y,.025)*(1.-smoothstep(.20,.27,ax))*step(1.15,z);c=mix(c,vec3(.42,.13,.10),lip*.75);
  float br=bd(15.90+.10*ax-.12*ax*ax*2.,15.985+.10*ax-.12*ax*ax*2.,y,.02)*bd(.13,.50,ax,.03)*step(.8,z);c=mix(c,vec3(.03,.018,.012),br*.85);
  float ln=z<.1?mix(14.91,15.11,clamp((z+.6)/.7,0.,1.)):z<.45?mix(15.11,15.41,(z-.1)/.35):z<.75?mix(15.41,15.91,(z-.45)/.3):mix(15.91,16.31,clamp((z-.75)/.25,0.,1.));
  bool ear=ax>.66&&z>.12&&z<.62&&y<15.98&&y>15.11;float st=n3(vec3(p.x*26.,y*5.,z*26.));float hr=ear?0.:smoothstep(-.03,.07,y-ln+(st-.5)*.12);if(y>14.6){c=mix(c,vec3(.016,.012,.010)*(.5+st*1.3),hr);gR=mix(gR,.48,hr);gH+=st*.02*hr;}
  float bdz=smoothstep(14.55,14.75,y)*(1.-smoothstep(15.0,15.3,y))*smoothstep(.2,.7,z);c=mix(c,c*vec3(.86,.88,.92),bdz*.35);
  if(p.x>0.&&t>1.93){c=WH*1.02;gR=.62;gH+=.010*n3(p*vec3(7.,7.,7.));c*=1.-.35*bd(1.95,1.985,t,.004);}}
 else if(id==1){vec2 q=vec2(ax-.293,y-15.68);float r=length(q);c=mix(vec3(.004),mix(vec3(.05,.022,.01),vec3(.68,.66,.63),smoothstep(.062,.070,r)),smoothstep(.026,.032,r));gR=.08;}
 else if(id==2){c=WH;gR=.86;float slv=step(.02,t)*step(1.7,ax);if(slv>.5&&t>.80)discard;if(slv<.5&&y<9.62)discard;
  if(slv<.5){float b1=bd(11.55,12.15,y,.01),b2=bd(11.32,11.42,y,.01);c=mix(c,OR,b1);c=mix(c,NV,b2);float pk=(1.-smoothstep(.10,.11,ax))*step(12.4,y)*step(0.,z);c=mix(c,c*.93,pk);c=mix(c,vec3(.25),(1.-smoothstep(.028,.034,min(length(vec2(ax,y-12.7)),length(vec2(ax,y-13.2)))))*step(0.,z));float nk=(1.-smoothstep(.98,1.0,length(p.xz-vec2(0.,.12))))*step(13.3,y);c=mix(c,NV,nk);}
  else{c=mix(c,OR,bd(.72,.765,t,.003));}
  float w=n3(vec3(ax*2.2,y*.9+z*1.3,z*2.2))+.5*n3(vec3(p.x*4.,y*2.2+p.x*2.,z*4.));gH+=w*(.07+.09*smoothstep(12.2,9.9,y)*(1.-smoothstep(1.4,2.4,ax))+.05*smoothstep(1.4,2.4,ax));gH+=.002*n3(p*26.);}
 else if(id==3){if(y>9.98)discard;c=NV*(.9+.25*n3(p*30.));gR=.88;float sd=abs(z-.05);c*=1.-.35*(1.-smoothstep(.015,.03,sd))*step(1.4,ax);
  float kn=exp(-pow((y-4.9)/.9,2.)),an=exp(-pow((y-1.1)/.9,2.)),cr=exp(-pow((y-8.4)/.8,2.));gH+=(n3(vec3(p.x*2.,y*3.2+z*1.5,z*2.))+.5*n3(vec3(p.x*4.,y*6.,z*4.)))*(.03+.10*kn+.11*an+.08*cr);
  if(y>9.58){c=vec3(.012,.010,.009);gR=.35;gH=0.;if(z>0.&&ax<.24){c=vec3(.45,.43,.40);gR=.22;if(ax<.16&&y>9.66&&y<9.9)c*=.35;}}}
 else if(id==4){c=WH;gR=.45;c=mix(c,NV,1.-smoothstep(.27,.285,y));c=mix(c,OR,bd(.285,.36,y,.006));c=mix(c,NV,bd(.0,1.,fract((z*.9+y*.9)*2.2)*2.6,.05)*bd(.5,1.05,y,.01)*bd(.25,.85,z,.01)*step(.0,1.));gH+=.01*n3(p*14.);}
 else{c=OR;gR=.8;float a=t;if(t<1.5){gH-=.05*smoothstep(.012,.0,abs(fract(t*6.)-.5)/6.);if(z>.7){float d=length(vec2(p.x,(y-16.33)));c=mix(c,WH,(1.-smoothstep(.15,.165,d)));c=mix(c,OR,1.-smoothstep(.085,.10,d));}}else if(t>2.5)c=OR*.35;gH+=.002*n3(p*22.);}
 return c;}
`+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=look();').replace('#include <roughnessmap_fragment>','float roughnessFactor=gR;').replace('#include <normal_fragment_maps>',`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 gA=cross(sy,normal),gB=cross(normal,sx);float dt=dot(sx,gA);vec2 dh=vec2(dFdx(gH),dFdy(gH))*.107;vec3 gd=sign(dt)*(dh.x*gA+dh.y*gB);float lim=abs(dt);if(lim>1e-12)normal=normalize(lim*normal-clamp(gd,-lim*.9,lim*.9));}`)};
const bones=B.bones.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=false;return b}),sk=new T.Skeleton(bones,B.bones.map(b=>new T.Matrix4().makeTranslation(-J[b].x,-J[b].y,-J[b].z))),bi={};B.bones.forEach((b,i)=>bi[b]=i);
const shMs=shM.clone();shMs.skinning=true;const I4=new T.Matrix4();for(const[m,grp]of[[mat,golfer],[shMs,shade]]){const o=new T.SkinnedMesh(g,m);o.bindMode='detached';o.bind(sk,I4);o.frustumCulled=false;o.matrixAutoUpdate=false;grp.add(o)}
const S1=V(U,U,U),set=(b,p,q)=>bones[bi[b]].matrixWorld.compose(p,q,S1);
// ---- 클럽
const part=(geo,m)=>{const a=new T.Mesh(geo,m),b=new T.Mesh(geo,shM);for(const[o,q]of[[a,golfer],[b,shade]]){o.matrixAutoUpdate=false;q.add(o)}return(p,q,s)=>{a.matrix.compose(p,q,s);b.matrix.copy(a.matrix)}};
const dark=std(0x101318,{roughness:.25,metalness:.3}),stick=(r1,r2,L,m)=>{const geo=new T.CylinderGeometry(r2,r1,L,14);geo.translate(0,L/2,0);const f=part(geo,m);return(p,d)=>f(p,new T.Quaternion().setFromUnitVectors(V(0,1,0),d),V(1,1,1))};
// ---- 자세의 기준점 (미터)
const TGT=V(0,0,-1),UP=V(0,1,0),HIP=V(-1.16,.875,0),SPL=(J.uaL.y-J.pelvis.y)*U,LEAN=27*D,SP0=V(Math.sin(LEAN),Math.cos(LEAN),0),CH=HIP.clone().addScaledVector(SP0,SPL),AD=V(-.66,.735,0),RL=AD.distanceTo(CH),D0=AD.clone().sub(CH).normalize(),BL=V(-.03,.05,0),CL=BL.distanceTo(AD),E0=BL.clone().sub(AD).normalize(),PN=V(-E0.y,E0.x,0);
const grip=stick(.0135,.0115,.27,std(0x1a1c1f,{roughness:.9})),shaft=stick(.0065,.0052,CL-.13,std(0x2b3138,{metalness:.6,roughness:.3})),ferr=stick(.009,.011,.05,dark);
const headG=(()=>{const geo=new T.SphereGeometry(1,40,28),p=geo.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(z<-.42)z=-.42-(z+.42)*-.10;y=y>0?y*.62:y*.45;p.setXYZ(i,x*(1+.08*-z),y,z)}geo.computeVertexNormals();return geo})(),clubH=part(headG,new T.MeshPhysicalMaterial({color:0x0b0d10,metalness:.3,roughness:.25,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.2})),faceP=part(new T.CircleGeometry(1,28),std(0xb9c0c6,{metalness:.8,roughness:.35,side:2}));
const cross=(a,b)=>a.clone().cross(b),mb=new T.Matrix4(),qb=(x,y,z)=>new T.Quaternion().setFromRotationMatrix(mb.makeBasis(x,y,z));
// 뼈 방향 a와 기준 방향 r로 만든 회전
const fr=(a,r)=>{const x=a.clone().normalize(),z=cross(x,r).normalize();return qb(x,cross(z,x),z)},inv=q=>q.clone().invert(),sub=(a,b)=>J[a].clone().sub(J[b]);
const Lz=(a,b)=>J[a].distanceTo(J[b])*U,bind={};
for(const s of['L','R']){const a=sub('fa1'+s,'ua'+s).normalize(),f=sub('hand'+s,'fa1'+s).normalize(),hn=cross(a,f).normalize(),hd=sub('knuckle'+s,'hand'+s).normalize();let lt=sub('idx'+s,'pky'+s);lt.addScaledVector(hd,-lt.dot(hd)).normalize();let pn=cross(hd,lt);if(pn.dot(sub('tips'+s,'knuckle'+s))<0)pn.negate();
 bind[s]={ua:inv(fr(a,hn)),fa:inv(fr(f,hn)),f,hd,lt,pn,hand:inv(fr(hd,lt)),mir:cross(hd,lt).dot(pn),th:inv(fr(sub('sh'+s,'th'+s),V(0,0,1))),sh:inv(fr(sub('foot'+s,'sh'+s),V(0,0,1))),clav:sub('ua'+s,'clav'+s).normalize(),l1:Lz('ua'+s,'fa1'+s),l2:Lz('fa1'+s,'hand'+s),t1:Lz('th'+s,'sh'+s),t2:Lz('sh'+s,'foot'+s)}}
// 두 뼈 역계산: a에서 b까지 길이 l1,l2, 꺾이는 쪽 pole
function ik(a,b,l1,l2,pole){const d=b.clone().sub(a),L=Math.min(d.length(),(l1+l2)*.992);d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(1e-5,l1*l1-x*x)),nn=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();return{k:a.clone().addScaledVector(d,x).addScaledVector(nn,h),e:a.clone().addScaledVector(d,L)}}
const tip=V();let last=null;
const FOOT={L:V(-1.075,J.footL.y*U,-.235),R:V(-1.075,J.footR.y*U,.235)};
function club(t){const a=t*D,fold=RL*(1-.10*sm(0,150,-t)-.20*sm(60,150,t)),f=(t-88*sm(18,95,-t)+88*sm(30,130,t))*D;return{a,fold,f,cd:E0.clone().multiplyScalar(Math.cos(f)).addScaledVector(TGT,Math.sin(f)).normalize(),nm:TGT.clone().multiplyScalar(Math.cos(f)).addScaledVector(E0,-Math.sin(f)).normalize()}}
function pose(th){const t=Math.max(-190,Math.min(165,th));if(t===last)return;last=t;
 const up=sm(0,150,-t),fo=sm(0,140,t),im=Math.exp(-(((t-12)/40)**2)),al=Math.max(-90,Math.min(104,t*.62+im*6))*D,hl=Math.max(-40,Math.min(92,t*(t<0?.27:.62)+im*22))*D;
 const lean=(27-3*up-25*sm(25,150,t))*D,tilt=(.5*up-7*im-9*fo)*D,sp=V(Math.sin(lean)*Math.cos(tilt),Math.cos(lean)*Math.cos(tilt),-Math.sin(tilt)).normalize();
 const hp=HIP.clone().add(V(.05*fo,-.012*up+.035*fo,.028*up-.075*im-.13*fo)),ch=hp.clone().addScaledVector(sp,SPL),fw=V(sp.y,-sp.x,0).normalize(),fz=cross(fw,sp).normalize();fw.copy(cross(sp,fz)).normalize();if(fz.dot(TGT)<0)fz.negate();
 // lead: 목표 쪽 옆 방향, 회전각만큼 척추 둘레로 돈다
 const lead=a=>fz.clone().multiplyScalar(Math.cos(a)).addScaledVector(fw,-Math.sin(a)*(cross(fz,sp).dot(fw)>0?1:1)).normalize(),frame=a=>{const x=lead(a);return qb(x,sp,cross(x,sp))},qC=frame(al),qP=frame(hl);
 set('pelvis',hp,qP);const mid=J.pelvis,wL=[['sp1',.12],['sp2',.38],['sp3',.6],['sp4',.8],['chest',1]],at=(j,q,k)=>hp.clone().addScaledVector(sp,(J[j].y-mid.y)*U).add(V(J[j].x-mid.x,0,J[j].z-mid.z).multiplyScalar(U).applyQuaternion(q));
 for(const[b,k]of wL){const q=qP.clone().slerp(qC,k);set(b,at(b,q),q)}
 // 머리: 임팩트까지 공을 보고, 그다음 공을 따라간다
 const hq0=at('neck',qC),k2=sm(18,115,t),look=V(.80,-.60,0).lerp(V(.25,.05,-1),k2).normalize(),hx=cross(UP.clone().lerp(sp,.55*(1-k2)),look).normalize(),qH=qb(hx,cross(look,hx),look),qN=qC.clone().slerp(qH,.5);
 set('neck',hq0,qN);set('head',hq0.clone().add(sub('head','neck').multiplyScalar(U).applyQuaternion(qN)),qH);
 // 손과 클럽
 const c=club(t),H=ch.clone().addScaledVector(D0,Math.cos(c.a)*c.fold).addScaledVector(TGT,Math.sin(c.a)*c.fold),perp=PN.clone().negate(),hd=c.cd.clone().multiplyScalar(.80).addScaledVector(perp,.42).normalize(),lt=c.cd.clone().multiplyScalar(.42).addScaledVector(perp,-.80).normalize();
 for(const s of['L','R']){const b=bind[s],sg=s=='L'?1:-1,pn=cross(hd,lt).multiplyScalar(b.mir>0?1:-1),wr=H.clone().addScaledVector(c.cd,sg*-.040).addScaledVector(hd,-.072).addScaledVector(pn,-.026);
  const qHa=fr(hd,lt).multiply(b.hand);let sh=at('ua'+s,qC);const dd=wr.clone().sub(sh),ov=dd.length()-(b.l1+b.l2)*.975;if(ov>0)sh.addScaledVector(dd.normalize(),Math.min(.075,ov));
  const cp=at('clav'+s,qC),cd1=sh.clone().sub(cp).normalize(),q0=b.clav.clone().applyQuaternion(qC),qCl=new T.Quaternion().setFromUnitVectors(q0,cd1).multiply(qC);set('clav'+s,cp,qCl);
  const pole=s=='L'?V(-.15,-1,0).addScaledVector(TGT,.35+.9*fo-.5*up).addScaledVector(fw,-.2):V(-.35,-1,0).addScaledVector(TGT,-.35-.2*up+.4*fo),r=ik(sh,wr,b.l1,b.l2,pole),ud=r.k.clone().sub(sh).normalize(),fd=wr.clone().sub(r.k).normalize(),hn=cross(ud,fd).normalize();
  const qU=fr(ud,hn).multiply(b.ua),qF=fr(fd,hn).multiply(b.fa),qT=new T.Quaternion().setFromUnitVectors(b.f.clone().applyQuaternion(qHa),fd).multiply(qHa);
  set('ua'+s,sh,qU);set('fa1'+s,r.k,qF.clone().slerp(qT,.15));const w=J['fa2'+s].distanceTo(J['fa1'+s])/J['hand'+s].distanceTo(J['fa1'+s]);set('fa2'+s,r.k.clone().lerp(wr,w),qF.clone().slerp(qT,.62));set('hand'+s,wr,qHa);
  // 다리: 뒷발은 피니시에서 발끝으로 선다
  const tr=s=='R'?1:0,yaw=(s=='L'?-1:1)*-1*.22+(tr?-1.05*fo:-.12*fo),pit=tr?1.05*fo:0,qY=new T.Quaternion().setFromAxisAngle(UP,Math.PI/2+(s=='L'?.26:-.12)+(tr?.95*fo:.1*fo)),qFt=qY.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),pit));
  const toe=sub('toe'+s,'foot'+s).multiplyScalar(U),an=FOOT[s].clone().add(toe.clone().applyQuaternion(qY)).sub(toe.applyQuaternion(qFt));an.y=Math.max(an.y,FOOT[s].y);set('foot'+s,an,qFt);
  const hj=hp.clone().add(sub('th'+s,'pelvis').multiplyScalar(U).applyQuaternion(qP)),kp=V(1,.1,0).addScaledVector(TGT,s=='L'?.22-.35*up+.25*fo:-.18+1.1*fo).normalize(),l=ik(hj,an,b.t1,b.t2,kp);
  set('th'+s,hj,fr(l.k.clone().sub(hj),kp).multiply(b.th));set('sh'+s,l.k,fr(an.clone().sub(l.k),kp.clone().lerp(V(0,0,1).applyQuaternion(qY),.4)).multiply(b.sh))}
 sk.update();
 tip.copy(H).addScaledVector(c.cd,CL);grip(H.clone().addScaledVector(c.cd,-.115),c.cd);shaft(H.clone().addScaledVector(c.cd,.12),c.cd);
 const toeD=c.cd.clone().addScaledVector(PN,.75).normalize(),cz=c.nm,cy=cross(cz,toeD).normalize();if(cy.dot(PN)<0)cy.negate();const hc=tip.clone().addScaledVector(toeD,.028).addScaledVector(cz,-.040),qh=qb(cross(cy,cz.clone().negate()).normalize(),cy,cz.clone().negate());clubH(hc,qh,V(.062,.052,.060));faceP(hc.clone().addScaledVector(cz,.0285),qh,V(.050,.024,1));ferr(tip.clone().addScaledVector(c.cd,-.045),c.cd)}
return{pose,tip,arcPoint(t){const c=club(t),H=CH.clone().addScaledVector(D0,Math.cos(c.a)*c.fold).addScaledVector(TGT,Math.sin(c.a)*c.fold);return[H.clone().addScaledVector(c.cd,CL),H.addScaledVector(c.cd,CL*.55)]},bind}}
