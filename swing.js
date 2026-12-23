// 몸 관절 좌표에서 골프 스윙을 읽는다. 카메라를 정면으로 보고 선 자세 기준.
// 입력: {t(ms), pts:[{x,y,v}]} — x는 화면 비율을 곱해 y와 같은 단위로 맞춘 값, v는 보이는 정도(0~1)
(function(g){
const med=a=>{const s=[...a].sort((x,y)=>x-y),n=s.length>>1;return s.length%2?s[n]:(s[n-1]+s[n])/2};
const DEG=180/Math.PI,EXP={LS:11,RS:12,LW:15,RW:16,LH:23,RH:24,NOSE:0};
class SwingReader{
 constructor(on={}){this.on=on;this.lefty=false;this.reset()}
 reset(){this.st='lost';this.still=0;this.lt=0;this.th=0;this.raw=null;this.miss=0;this.scale=0;this.cool=0;this.hist=[];this.sm=null;this.win=[]}
 to(s,why){if(this.st!==s){this.st=s;this.on.state?.(s,why)}}
 // 관절 → 손 각도(아래=0, 백스윙=음수), 상체 위치, 몸 크기
 read(pts){const s=this.lefty?-1:1,q=n=>{const p=pts[EXP[n]];return{x:p.x*s,y:p.y,v:p.v??1}},LS=q('LS'),RS=q('RS'),LH=q('LH'),RH=q('RH'),LW=q('LW'),RW=q('RW'),NO=q('NOSE');
  if(Math.min(LS.v,RS.v)<.5||Math.max(LH.v,RH.v)<.35)return null;
  const C={x:(LS.x+RS.x)/2,y:(LS.y+RS.y)/2},H={x:(LH.x+RH.x)/2,y:(LH.y+RH.y)/2},len=Math.hypot(C.x-H.x,C.y-H.y);if(len<.06)return null;
  const a=Math.max(.02,LW.v),b=Math.max(.02,RW.v),W={x:(LW.x*a+RW.x*b)/(a+b),y:(LW.y*a+RW.y*b)/(a+b)};
  return{C,H,len,W,wv:Math.max(LW.v,RW.v),gap:Math.hypot(LW.x-RW.x,LW.y-RW.y),nose:NO,top:Math.min(NO.y,C.y)}}
 push(t,pts){
  const r=pts&&this.read(pts),dt=t-this.lt;
  if(!r||r.wv<.15){ // 빠른 스윙 중 잠깐 놓치는 것은 봐준다
   if(t-this.lt>((this.st=='down'||this.st=='back')?450:700)){if(this.st!='cool'||t>this.cool)this.to('lost');this.still=0;this.raw=null}return}
  this.lt=t;
  this.scale=this.scale?this.scale+(r.len-this.scale)*(this.st=='down'||this.st=='back'?0:.12):r.len;
  const S=this.scale,ang=Math.atan2(r.W.x-r.C.x,r.W.y-r.C.y)*DEG;
  let d=this.raw==null?0:ang-this.raw;
  // 다운스윙은 한 프레임에 크게 움직이므로 목표 쪽 회전으로 풀어 읽는다
  if(this.st=='down'){while(d<-60)d+=360;while(d>=300)d-=360}else{while(d<-180)d+=360;while(d>=180)d-=360}
  const prev=this.th;this.th=this.raw==null||['lost','aim','ready','cool'].includes(this.st)?ang:prev+d;this.raw=ang;
  const h=this.hist;h.push({t,th:this.th,cx:(r.C.x*2+r.nose.x)/3});while(h.length&&t-h[0].t>4000)h.shift();
  // 관절 좌표는 가만히 있어도 떨린다. 부드럽게 만든 손 위치가 0.6초 동안 머문 범위로 멈춤을 본다
  const kf=1-Math.exp(-Math.min(dt,200)/110);this.sm=this.sm?{x:this.sm.x+(r.W.x-this.sm.x)*kf,y:this.sm.y+(r.W.y-this.sm.y)*kf}:{...r.W};
  const w=this.win;w.push({t,x:this.sm.x,y:this.sm.y,th:ang});while(w.length&&t-w[0].t>600)w.shift();
  const xs=w.map(p=>p.x),ys=w.map(p=>p.y),spread=Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))/S,calm=spread<.3&&t-w[0].t>250;
  this.on.move?.(this.th,this.st);
  const addr=Math.abs(med(w.map(p=>p.th)))<38&&r.gap<.8*S;
  switch(this.st){
  case'lost':this.still=0;this.to('aim');break;
  case'cool':if(t>this.cool)this.to('aim');break;
  case'aim':
   if(addr&&calm)this.still+=dt;else this.still=Math.max(0,this.still-dt*2);
   this.on.hold?.(Math.min(1,this.still/420));
   if(this.still>420){this.a0=med(w.map(p=>p.th));this.cx0=h[h.length-1].cx;this.t0=t;this.to('ready')}break;
  case'ready':
   if(Math.abs(this.th-this.a0)<9){this.a0+=(this.th-this.a0)*.08;this.cx0+=(h[h.length-1].cx-this.cx0)*.1;this.t0=t}
   if(this.th-this.a0<-24){this.min=this.th;this.tMin=t;this.to('back')}
   else if(this.th-this.a0>45){this.still=0;this.to('aim')}break;
  case'back':
   if(this.th<this.min){this.min=this.th;this.tMin=t}
   if(this.min<-330){this.still=0;this.to('aim');break}
   if(this.th>this.min+14){
    if(this.min>-72){if(this.th>-20){this.still=0;this.to('aim')}break} // 가볍게 흔든 왜글은 무시
    this.to('down');if(this.th>=this.a0)this.hit(t)}
   else if(t-this.t0>4500){this.still=0;this.to('aim')}break;
  case'down':
   if(this.th>=this.a0)this.hit(t);
   else if(t-this.tMin>1400){this.still=0;this.to('aim','slow')}break}}
 // 두 프레임 사이에서 각도 a를 지난 순간을 보간한다
 at(a,from){const h=this.hist;for(let i=1;i<h.length;i++)if(h[i].t>from&&h[i-1].th<a&&h[i].th>=a){const k=(a-h[i-1].th)/(h[i].th-h[i-1].th);return{t:h[i-1].t+k*(h[i].t-h[i-1].t),cx:h[i-1].cx+k*(h[i].cx-h[i-1].cx)}}return null}
 // 백스윙에서 각도 a를 지나 내려간 순간 (꼭대기 직전의 마지막 통과)
 atBack(a){const h=this.hist;for(let i=h.length-1;i>0;i--)if(h[i].t<=this.tMin&&h[i-1].th>a&&h[i].th<=a){const k=(a-h[i-1].th)/(h[i].th-h[i-1].th);return h[i-1].t+k*(h[i].t-h[i-1].t)}return null}
 // 꼭대기에서는 손이 거의 멈춰 시각이 흔들리므로, 손이 빠르게 지나는 각도를 기준으로 시간을 잰다
 hit(t){const A=this.a0,H=this.hist,last=H[H.length-1],e=this.at(A,this.tMin)||{t,cx:last.cx},low=H.filter(q=>q.t>this.t0-50).map(q=>q.th).sort((a,b)=>a-b),turn=Math.min(170,A-(low[1]??this.min));
  const lv=A-turn*.7,m=this.at(lv,this.tMin-1),tD=m&&e.t>m.t?m.t:this.tMin,down=Math.max(45,e.t-tD),t1=this.atBack(A-turn*.25)??this.t0,back=Math.max(60,tD-t1);
  this.cool=t+1300;this.still=0;this.to('cool');
  // 내려오는 동안 두 장도 못 봤으면 믿을 수 없는 측정이다
  if(H.filter(q=>q.t>=this.tMin&&q.t<=t).length<3){this.on.skip?.();return}
  this.on.hit?.({speed:Math.min(2500,turn*.7/down*1000),back,down,tempo:back/down,turn,lunge:(e.cx-this.cx0)/this.scale,t:e.t})}}
const cl=(x,a,b)=>Math.max(a,Math.min(b,x));
const half=x=>Math.round(x*2)/2+0;
// 몸풀기 스윙들로 기준을 만든다
const calibrate=a=>({speed:cl(med(a.map(s=>s.speed)),120,2000),tempo:cl(med(a.map(s=>s.tempo)),1.8,6.5),lunge:cl(med(a.map(s=>s.lunge)),-.25,.25)});
// 두 번의 몸풀기가 서로 많이 다르면 하나가 잘못 읽힌 것이므로 한 번 더 받는다
const agree=a=>a.length>1&&Math.abs(Math.log(a[0].tempo/a[1].tempo))<.45&&Math.abs(Math.log(a[0].speed/a[1].speed))<.45;
// 치는 동안에도 기준을 조금씩 내 스윙 쪽으로 옮긴다
const adapt=(r,s)=>({speed:r.speed*(cl(s.speed/r.speed,.7,1.4))**.12,tempo:cl(r.tempo*(cl(s.tempo/r.tempo,.5,2))**.2,1.8,6.5),lunge:r.lunge+cl(s.lunge-r.lunge,-.15,.15)*.12});
// 측정값 → 궤도·페이스·볼스피드. 실제 클럽을 잰 값이 아니라 게임 규칙이다.
function toShot(s,ref){
 const dead=(x,d)=>Math.sign(x)*Math.max(0,Math.abs(x)-d),lg=dead(s.lunge-ref.lunge,.05),tp=dead(Math.log(ref.tempo/cl(s.tempo,.3,20)),.26);
 const path=half(cl(-lg*42,-9,9)),face=half(cl(path*.45+cl(tp*13,-5,5),-8,8)),v0=cl(60.4*(cl(s.speed/ref.speed,.2,1.6))**.42,32,66);
 return{path,face,v0,tp,lg,power:s.speed/ref.speed}}
g.Swing={SwingReader,calibrate,agree,adapt,toShot,DEFAULT:{speed:480,tempo:4,lunge:0}};
})(typeof self!='undefined'?self:globalThis);
