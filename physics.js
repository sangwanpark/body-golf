// 공의 비행과 바운드. 좌표(미터): x=오른쪽, y=위, -z=목표. 화면 코드와 분리돼 있어 따로 시험할 수 있다.
(function(g){
const D=Math.PI/180,SL=14,DT=.01;
const BUNK=[[-25,-234,7,4],[24,-239,6,8],[31,-160,5,9],[-33,-122,5,8]];
const inE=(x,z,a,b,c,d)=>((x-a)/c)**2+((z-b)/d)**2<=1;
function lie(x,z){
 if(Math.abs(x)>78||z>40||z<-352)return'ob';
 if(inE(x,z,0,-250,16,14))return'green';
 for(const b of BUNK)if(inE(x,z,...b))return'bunker';
 if(z<=-26&&z>=-237&&x>-(21+3*Math.sin(z/24))&&x<21+3.4*Math.sin(z/29+2))return'fairway';
 // 티샷 통로는 좁고, 멀리 갈수록 숲이 물러난다
 const e=z>-60?27:z>-110?27+(-60-z)*.1:z>-165?32+(-110-z)*.145:42;return Math.abs(x)>e||z<-284?'woods':'rough'}
// wx: 오른쪽으로 부는 바람, wz: 음수면 뒷바람(목표 쪽). aim: 조준(도, +오른쪽)
function flight({path=0,face=0,v0=56,la=12.5,back=2900,wx=0,wz=0,aim=0}){
 const R=.02135,K=.6*Math.PI*R*R/.04593,start=.85*face+.15*path,h=(start+aim)*D,T=Math.atan((face-path)/SL),w0=back/Math.cos(T)*Math.PI/30;
 const c=Math.cos(la*D)*v0,p=[0,.04,0],v=[Math.sin(h)*c,Math.sin(la*D)*v0,-Math.cos(h)*c],u=[Math.cos(T)*Math.cos(h),-Math.sin(T),Math.cos(T)*Math.sin(h)],pts=[[...p]];
 let t=0,ap=0,i=0;
 for(;t<14;){
  // 땅 가까이는 바람이 약하다
  const k=Math.min(1,.35+p[1]/16),r=[v[0]-wx*k,v[1],v[2]-wz*k],s=Math.hypot(...r)||1e-6,S=R*w0*Math.exp(-t/25)/s,Cl=.46*S**.4,Cd=.21+.2*S;
  const L=[u[1]*r[2]-u[2]*r[1],u[2]*r[0]-u[0]*r[2],u[0]*r[1]-u[1]*r[0]];
  for(let j=0;j<3;j++){v[j]+=DT*(K*s*(Cl*L[j]-Cd*r[j])-(j==1?9.81:0));p[j]+=DT*v[j]}
  t+=DT;i++;ap=Math.max(ap,p[1]);const end=p[1]<=0;if(end)p[1]=0;
  if(end||i%2==0)pts.push([...p]);if(end)break}
 const land=[...p],nAir=pts.length-1,x=land[0],z=land[2],a=aim*D;
 const curve=x*Math.cos(h)+z*Math.sin(h);
 // 바운드와 구르기: 떨어진 곳에 따라 튀는 정도와 마찰이 다르다
 const G={fairway:[.36,.68,3.6],green:[.3,.6,2.6],rough:[.2,.42,8],woods:[.12,.3,10],bunker:[0,.12,14],ob:[.2,.4,8]};
 let vy=-v[1],n=0;const vh=[v[0],v[2]];
 for(;n<1200;n++){const[e,f,m]=G[lie(p[0],p[2])];
  if(p[1]<=0){if(vy>0&&n==0||vy<0){vy=Math.abs(vy)*e;vh[0]*=f;vh[1]*=f;if(vy<.9)vy=0}p[1]=0}
  if(vy||p[1]>0){vy-=9.81*DT*2;p[1]=Math.max(0,p[1]+vy*DT*2);if(p[1]==0&&vy>-.9)vy=0}
  else{const s=Math.hypot(...vh);if(s<.25)break;const q=Math.max(0,s-m*DT*2)/s;vh[0]*=q;vh[1]*=q}
  p[0]+=vh[0]*DT*2;p[2]+=vh[1]*DT*2;pts.push([...p])}
 return{pts,nAir,dt:DT*2,air:t,apex:ap,start,curve,land,carry:Math.hypot(x,z),total:Math.hypot(p[0],p[2]),side:p[0],end:[...p],lie:lie(p[0],p[2]),aim}}
const N=[['풀 훅','스트레이트 훅','푸시 드로우'],['풀','스트레이트','푸시'],['풀 페이드','슬라이스','푸시 슬라이스']];
// 구질 이름은 바람을 뺀 스윙 자체의 휨으로 정한다
function shape(path,face,v0){const r=flight({path,face,v0}),k=face-path,a=r.start<-1?0:r.start>1?2:1,b=k<-.6?0:k>.6?2:1,big=Math.abs(r.curve)>14;
 const nm=b==1?N[1][a]:['풀 ','','푸시 '][a]+(b==0?(big?'훅':'드로우'):(big?'슬라이스':'페이드'));return{name:nm,curve:r.curve,start:r.start,b,a}}
const MULT={green:1.5,fairway:1,rough:.6,bunker:.4,woods:.2,ob:0};
const points=(r,streak)=>Math.round(r.total*MULT[r.lie])+((r.lie=='fairway'||r.lie=='green')&&streak>0?Math.min(5,streak)*10:0);
g.Physics={flight,shape,lie,points,MULT,BUNK};
})(typeof self!='undefined'?self:globalThis);
