// 진행, 조작, 점수
{
const $=i=>document.getElementById(i),D=Math.PI/180,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),{flight,shape,points}=Physics,{SwingReader,calibrate,agree,adapt,toShot,DEFAULT}=Swing,BALLS=10,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mem={get(k,d){try{return JSON.parse(localStorage.getItem('bodygolf-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('bodygolf-'+k,JSON.stringify(v))}catch{}}};
const LIE={green:'그린에 올렸습니다',fairway:'페어웨이',rough:'러프',bunker:'벙커',woods:'숲',ob:'OB'};
const show=(id,on=true)=>{$(id).hidden=!on},f1=x=>String(Math.round(Math.abs(x)*10)/10),lr=x=>x<0?'왼쪽':'오른쪽';
let W=null,mode=null,phase='home',shots=[],seed=Date.now()%1e6,wind={x:0,z:0},aim=0,ref=null,warm=[],lefty=!!mem.get('lefty',false),timer=0,armed=false;
try{W=makeScene($('v'),{lite:Math.min(screen.width,screen.height)<800})}catch(e){console.error(e);$('home').querySelector('p').textContent='이 브라우저에서는 3D 화면을 열 수 없습니다. 크롬이나 사파리 최신 버전에서 열어 주세요.';show('pick',false)}
// ---- 소리
let ac=null,sound=mem.get('sound',true);
const audio=()=>{try{ac??=new(window.AudioContext||webkitAudioContext)();ac.resume()}catch{}};
function tone(f,t=.12,v=.2,type='sine',at=0,to){if(!ac||!sound)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,n);if(to)o.frequency.exponentialRampToValueAtTime(to,n+t);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.0008,n+t);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+t)}
function noise(t,v,freq,q=1,at=0){if(!ac||!sound)return;const b=ac.createBuffer(1,ac.sampleRate*t,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**2;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;g.gain.value=v;s.connect(f).connect(g).connect(ac.destination);s.start(ac.currentTime+at)}
const snd={ready(){tone(1150,.16,.3)},hit(p){noise(.05,.9*p,3200,.7);tone(2100,.09,.28*p,'triangle',0,900);tone(330,.06,.3*p,'sine',0,120)},swish(){noise(.22,.35,1400,.6)},land(){noise(.09,.4,260,.8)},good(){[660,880,1100].forEach((f,i)=>tone(f,.2,.14,'triangle',i*.09))}};
// ---- 화면 갱신: 움직일 때만 그린다
let dirty=true,lastT=0,slow=0,anim=null,thWant=0,th=0,raf=0,flying=null;
const wake=()=>{dirty=true;if(!raf)raf=requestAnimationFrame(frame)};
function frame(now){raf=0;const dt=cl((now-lastT)/1000,.001,.06),gap=now-lastT;lastT=now;let go=false;
 if(!W)return;
 if(gap>42&&gap<400&&(flying||phase=='ready'))slow++;else slow=Math.max(0,slow-1);if(slow>24){slow=0;W.slower()}
 if(anim){const k=cl((now-anim.t)/anim.d,0,1),e=1-(1-k)**2.4;th=thWant=anim.a+(anim.b-anim.a)*e;if(anim.trail)W.sweep(Math.max(-150,th-70*(1-k)-1),th);if(k==1){anim=null;W.hideSweep()}go=true}
 else if(Math.abs(thWant-th)>.2){const old=th;th+=(thWant-th)*(1-Math.exp(-dt*38));if(th-old>9)W.sweep(old-20,th);else W.hideSweep();go=true}
 W.pose(th);
 if(flying)go=fly(now)||go;
 go=W.stepCam(dt)||go;W.draw();dirty=false;if(go||mode=='cam'&&(phase=='ready'||phase=='warm'))wake()}
// 당기는 중이 아니면 안내 점도 새 화면 크기에 맞춘다 (폰을 돌리면 화면 밖에 남았다)
new ResizeObserver(()=>{W?.resize();if(mode=='tap'&&!g)padIdle();wake()}).observe($('v'));
const swingTo=(b,d,trail)=>{anim={a:th,b,d:calm?1:d,t:performance.now(),trail};wake()};
// ---- 안내 문구
function say(a,b='',bar=false){show('msg',!!a);$('m1').textContent=a||'';$('m2').textContent=b;show('bar',bar)}
function hud(){$('cnt').textContent=phase=='warm'?'몸풀기':`${Math.min(shots.length+(phase=='card'||phase=='fly'?0:1),BALLS)}/${BALLS}구`;$('score').textContent=(phase=='fly'?shots.slice(0,-1):shots).reduce((a,s)=>a+s.pt,0).toLocaleString()+'점';
 const v=Math.hypot(wind.x,wind.z);$('wa').style.transform=`rotate(${Math.atan2(wind.x,-wind.z)/D}deg)`;$('wt').textContent=v<.4?'바람 없음':v.toFixed(1)+'m/s';$('wind').setAttribute('aria-label','바람 '+v.toFixed(1)+'m/s');$('wa').style.opacity=v<.4?.3:1;
 $('aT').textContent=aim?`조준 ${lr(aim)} ${Math.abs(aim)}°`:'조준 가운데';$('snd').textContent=sound?'소리 켬':'소리 끔';$('snd').setAttribute('aria-pressed',sound)}
const rand=n=>{let t=Math.imul((seed+n*7919)^((seed+n*7919)>>>15),2246822519);t^=t>>>13;t=Math.imul(t,3266489917);return((t^t>>>16)>>>0)/4294967296};
function setWind(){const n=shots.length*2,a=rand(n)*6.283,v=shots.length?Math.round(rand(n+1)*35)/10:0;wind={x:Math.sin(a)*v,z:-Math.cos(a)*v}}
// 카메라로 칠 때는 휴대폰에 손이 닿지 않으므로 캐디가 바람만큼 조준을 돌려 준다
function caddie(){let lo=-8,hi=8;for(let i=0;i<9;i++){const m=(lo+hi)/2;flight({v0:60.4,wx:wind.x,wz:wind.z,aim:m}).side>0?hi=m:lo=m}return Math.round((lo+hi))/2}
function setAim(a){aim=cl(a,-8,8)+0;W.aim(aim);W.camTo('tee');hud();wake();keep()}
// ---- 한 구 준비
function ready(){clearTimeout(timer);phase='ready';flying=null;show('card',false);show('home',false);show('hud');setWind();if(mode=='cam')aim=caddie();W.aim(aim);
 W.mark(null);W.live(null,0);W.ghosts(shots.map(s=>s.path3));W.ball([0,.045,0]);W.camTo('tee',{},shots.length>0);swingTo(0,350);
 show('tools',mode=='tap');show('pad',mode=='tap');show('pip',mode=='cam');
 if(mode=='tap'){say(shots.length?'':'당겼다가 밀기',shots.length?'':'화면 아래로 당겼다가 위로 곧게 미세요');padIdle()}
 else{reader.reset();say('자세를 잡으세요','')}
 hud();wake();keep()}
// 게임 중 새 버전이 뜨거나 새로고침해도 친 공은 남긴다. 탭을 닫으면 지워진다
const SAVE='bodygolf-round',state=()=>({shots:shots.map(({path3,...s})=>s),seed,aim:mode=='tap'?aim:0});
function keep(){window.claude?.hot?.snapshot(state);try{shots.length?sessionStorage.setItem(SAVE,JSON.stringify(state())):sessionStorage.removeItem(SAVE)}catch{}}
function saved(){try{const d=JSON.parse(sessionStorage.getItem(SAVE));return Array.isArray(d?.shots)?d:null}catch{return null}}
function startRound(m){mode=m;document.body.classList.toggle('far',m=='cam');document.body.classList.toggle('left',lefty);if(shots.length>=BALLS)shots=[];if(!shots.length)seed=Date.now()%1e6;W.setLefty(lefty);if(m=='cam'&&!ref){warm=[];phase='warm';show('home',false);show('hud');show('pip');show('tools',false);show('pad',false);wind={x:0,z:0};aim=0;W.aim(0);W.ball([0,.045,0]);W.camTo('tee');reader.reset();say('몸풀기 스윙 2번','평소처럼 편하게 스윙하세요');hud();wake()}else ready()}
// ---- 친 순간
function hit(o){ // o: path, face, v0, power, tp, lg (오른손 기준)
 const g=lefty?-1:1,n=shots.length,r=flight({path:o.path*g,face:o.face*g,v0:o.v0,wx:wind.x,wz:wind.z,aim}),sh=shape(o.path,o.face,o.v0);let st=0;for(let i=n-1;i>=0&&/fairway|green/.test(shots[i].lie);i--)st++;
 const s={n:n+1,name:sh.name,path:o.path,face:o.face,curve:sh.curve*g,total:r.total,carry:r.carry,side:r.side,end:r.end,lie:r.lie,pt:points(r,st),streak:st,power:o.power,tp:o.tp,lg:o.lg,full:o.full??1,wd:r.total-flight({path:o.path*g,face:o.face*g,v0:o.v0,aim}).total,v0:o.v0,mode,path3:r.pts.slice(0,r.nAir+1)};
 shots.push(s);phase='fly';say('');show('tools',false);show('pad',false);snd.hit(cl(o.v0/62,.4,1));
 swingTo(155,520,true);flying={r,s,t:performance.now(),landed:false,rate:calm?6:1.75,cut:false};hud();wake();keep()}
function fly(now){const f=flying,{r}=f,t=Math.max(0,now-f.t)/1000,i=Math.min(r.pts.length-1,Math.floor(t*f.rate/r.dt)),p=r.pts[i];
 W.ball(p);W.live(r.pts,i+1);
 if(i<r.nAir){if(t>.3)W.camTo('fly',{ball:p,end:r.end},false,t<1.1?1.6:3.2)}
 else{if(!f.landed){f.landed=true;snd.land()}W.camTo('land',{end:r.end},false,2.4)}
 if(i>=r.pts.length-1&&!f.done){f.done=true;W.mark(r.end,Math.round(r.total)+'m');setTimeout(()=>{if(phase=='fly')card(f.s)},calm?0:450)}
 if(f.done)flying=null;return!f.done}
function because(s){const g=s.mode=='cam',k=s.face-s.path,sg=lefty?-1:1,a=[];
 if(s.tp>.04)a.push(g?'백스윙을 기준보다 서둘러 페이스가 열려 맞았습니다.':'미는 동작이 느려 페이스가 열렸습니다.');
 if(s.tp<-.04)a.push(g?'백스윙을 끌다가 급히 내려와 페이스가 닫혀 맞았습니다.':'오래 당겼다가 빠르게 밀어 페이스가 닫혔습니다.');
 if(s.lg>.01)a.push(g?'상체가 목표 쪽으로 쏠려 궤도가 아웃-인이 됐습니다.':`${lefty?'오른쪽':'왼쪽'}으로 비스듬히 밀어 궤도가 아웃-인이 됐습니다.`);
 if(s.lg<-.01)a.push(g?'상체가 뒤에 남아 궤도가 인-아웃이 됐습니다.':`${lefty?'왼쪽':'오른쪽'}으로 비스듬히 밀어 궤도가 인-아웃이 됐습니다.`);
 if(!a.length)a.push(g?'템포와 상체 위치가 기준 스윙과 거의 같았습니다.':'곧게 잘 밀었습니다.');
 if(Math.abs(k)>=.6)a.push(`그래서 공이 ${lr(k*sg)}으로 휩니다.`);
 if(s.power<.8)a.push(g?`손 속도는 기준의 ${Math.round(s.power*100)}%였습니다.`:s.full<.85?'끝까지 당기면 더 멀리 갑니다.':'더 빠르게 밀면 더 멀리 갑니다.');
 return a.join(' ')}
// 손가락 스윙은 당긴 시간/민 시간의 비율이 작을수록 "급한" 스윙이다
function card(s){phase='card';$('cN').textContent=s.name;$('cD').textContent=Math.round(s.total)+'m';$('lieT').textContent=`${LIE[s.lie]} · ${s.pt}점`+(s.streak&&/fairway|green/.test(s.lie)?` (연속 안착 +${Math.min(5,s.streak)*10})`:'');$('why').textContent=because(s);
 const pt=(x,a,b)=>x?(x<0?a:b)+' '+f1(x)+'°':'0°';$('nums').innerHTML=[['캐리',Math.round(s.carry)+'m'],['좌우',Math.abs(s.side)<.5?'가운데':lr(s.side)+' '+Math.round(Math.abs(s.side))+'m'],['궤도',pt(s.path,'아웃-인','인-아웃')],['페이스',pt(s.face,'닫힘','열림')],...(Math.abs(s.wd)>=1.5?[['바람',(s.wd>0?'+':'−')+Math.round(Math.abs(s.wd))+'m']]:[])].map(([a,b])=>`<span>${a} <b>${b}</b></span>`).join('');
 show('card');show('pip',false);hud();if(/fairway|green/.test(s.lie))snd.good();
 let n=mode=='cam'?6:0;const last=shots.length>=BALLS,txt=last?'결과 보기':'다음 공',tick=()=>{$('next').textContent=n?`${txt} (${n})`:txt;if(mode=='cam'){if(n--<=0)next();else timer=setTimeout(tick,1000)}};tick();$('next').focus({preventScroll:true})}
function next(){clearTimeout(timer);if(phase!='card')return;shots.length>=BALLS?finish():ready()}
// ---- 결과
const top=(a)=>Object.entries(a).sort((x,y)=>y[1]-x[1])[0];
function finish(){phase='end';const m=shots[shots.length-1].mode;Cam.stop();show('pip',false);show('card',false);show('hud',false);say('');show('end');$('end').scrollTop=0;const sum=shots.reduce((a,s)=>a+s.pt,0),b=mem.get('best250-'+m,0);$('total').textContent=sum.toLocaleString()+'점';
 const fw=shots.filter(s=>/fairway|green/.test(s.lie)).length;if(sum>b)mem.set('best250-'+m,sum);
 $('rec').textContent=(sum>b?(b?`최고 기록을 ${(sum-b).toLocaleString()}점 넘었습니다. `:'첫 기록입니다. '):`최고 기록은 ${b.toLocaleString()}점입니다. `)+`안착 ${fw}번, 평균 ${Math.round(shots.reduce((a,s)=>a+s.total,0)/shots.length)}m, 최장 ${Math.round(Math.max(...shots.map(s=>s.total)))}m`;
 const g=m=='cam',c={fast:0,slow:0,fwd:0,back:0};shots.forEach(s=>{if(s.tp>.04)c.fast++;if(s.tp<-.04)c.slow++;if(s.lg>.01)c.fwd++;if(s.lg<-.01)c.back++});const[k,n]=top(c);
 const TIP=g?{fast:['백스윙을 자주 서둘렀습니다','꼭대기에서 잠깐 쉰다는 느낌으로 내려와 보세요.'],slow:['백스윙을 끌다가 급히 내려올 때가 많았습니다','올리는 속도와 내리는 리듬을 매번 같게 맞춰 보세요.'],fwd:['상체가 자주 목표 쪽으로 쏠렸습니다','머리를 공 뒤에 남긴다는 느낌으로 스윙해 보세요.'],back:['상체가 자주 뒤에 남았습니다','피니시에서 배꼽이 목표를 향하게 끝까지 돌아 보세요.']}:{fast:['미는 동작이 자주 느렸습니다','당긴 다음 끊지 말고 바로 밀어 보세요.'],slow:['너무 오래 당기는 편입니다','당기는 시간을 조금 줄여 보세요.'],fwd:['비스듬히 밀어 아웃-인이 잦았습니다','처음 누른 점으로 돌아온다는 느낌으로 밀어 보세요.'],back:['비스듬히 밀어 인-아웃이 잦았습니다','처음 누른 점으로 돌아온다는 느낌으로 밀어 보세요.']};
 const[h,t]=n>=3?TIP[k]:['고르게 잘 쳤습니다','이제 거리를 늘려 250m 그린을 바로 노려 보세요.'];$('tH').textContent=h;$('tB').textContent=(n>=3?`10번 중 ${n}번입니다. `:'')+t;
 $('list').innerHTML=shots.map(s=>`<li><span>${s.n}</span><b style="text-align:left">${s.name}</b><span>${LIE[s.lie].split('에')[0]} ${Math.round(s.total)}m</span><b>${s.pt}점</b></li>`).join('');
 const L=[],R=[];for(let z=-28;z>=-234;z-=6){L.push(`${-(21+3*Math.sin(z/24))} ${z}`);R.unshift(`${21+3.4*Math.sin(z/29+2)} ${z}`)}
 $('map').innerHTML=`<path d="M${L.concat(R).join('L')}Z" fill="#7ba24b"/><ellipse cy="-250" rx="16" ry="14" fill="#a5cf6d"/>`+Physics.BUNK.map(b=>`<ellipse cx="${b[0]}" cy="${b[1]}" rx="${b[2]}" ry="${b[3]}" fill="#f1e4c0"/>`).join('')+[100,150,200].map(d=>`<path d="M-80 ${-d}H80" stroke="#fff" stroke-opacity=".35" stroke-width=".5"/><text x="-77" y="${-d-2}" fill="#fff" font-size="8">${d}m</text>`).join('')+`<path d="M0-250V-266L9-262 0-258" fill="#ff4a12" stroke="#fff"/><circle r="2.5" fill="#fff"/>`+shots.map(s=>{const x=cl(s.end[0],-76,76),z=cl(s.end[2],-304,4);return`<circle cx="${x}" cy="${z}" r="5.4" fill="#fff"/><text x="${x}" y="${z+2.7}" font-size="7.6" font-weight="700" text-anchor="middle" fill="#12200f">${s.n}</text>`}).join('');keep()}
function goHome(note){clearTimeout(timer);Cam.stop();phase='home';mode=null;flying=null;shots=[];for(const i of['hud','card','pip','pad','tools','end','help'])show(i,false);say('');show('home');W.mark(null);W.live(null,0);W.ghosts([]);W.ball([0,.045,0]);aim=0;W.aim(0);W.camTo('home',{},true);swingTo(-128,900);best();if(note)$('camNote').textContent=note;keep()}
function best(){const a=mem.get('best250-cam',0),b=mem.get('best250-tap',0);$('best').textContent=a||b?'최고 기록: '+[a&&`몸 스윙 ${a.toLocaleString()}점`,b&&`손가락 ${b.toLocaleString()}점`].filter(Boolean).join(', '):''}
// ---- 카메라 스윙
const reader=new SwingReader({
 move(t,st){if(phase=='ready'||phase=='warm'){if(!anim)thWant=cl(st=='aim'||st=='ready'?t*.7:t,-190,165);wake()}},
 state(st,why){if(phase!='ready'&&phase!='warm')return;$('pip').classList.toggle('ok',st=='ready');const w=phase=='warm'?`몸풀기 ${warm.length+1}/${Math.max(2,warm.length+1)}`:'';
  if(st=='lost')say('몸이 안 보여요','2~3미터 떨어져 머리부터 무릎까지 보이게 서 주세요');
  else if(st=='aim')say(why=='slow'?'조금 더 빠르게':w||'자세를 잡으세요','두 손을 모아 내리고 잠깐 멈추세요',true);
  else if(st=='ready'){snd.ready();say('스윙!',aim&&phase=='ready'?`캐디가 바람을 보고 ${lr(aim)} ${Math.abs(aim)}° 조준했습니다`:'')}
  else if(st=='back')say('')},
 hold(k){$('bar').firstChild.style.width=k*100+'%'},
 hit(s){if(phase=='warm'){snd.swish();warm.push(s);swingTo(150,300,true);if(warm.length<2||warm.length==2&&!agree(warm))setTimeout(()=>{if(phase=='warm'){say('좋아요, 한 번 더','같은 느낌으로 스윙하세요');swingTo(0,500)}},900);else{ref=calibrate(warm);phase='set';say('기준을 잡았습니다','이제 진짜 공을 칩니다');timer=setTimeout(()=>{if(phase=='set')ready()},1900)}return}
  if(phase=='ready'){const r=ref||DEFAULT;ref=adapt(r,s);hit(toShot(s,r))}},
 skip(){if(phase!='ready'&&phase!='warm')return;swingTo(150,300,true);setTimeout(()=>{if(phase=='ready'||phase=='warm'){say('한 번 더 스윙해 주세요','화면이 느려 스윙을 놓쳤습니다');swingTo(0,500)}},700)}});
const APP=window.claude?'이 화면에서는 카메라를 쓸 수 없습니다. Claude 앱에서는 막혀 있으니, 사파리나 크롬에서 이 페이지를 열어 주세요. 여기서는 손가락으로 칠 수 있습니다.':'카메라를 쓸 수 없습니다. 브라우저 설정에서 카메라를 허용했는지 확인하고, 카카오톡 같은 앱 안에서 열었다면 사파리나 크롬에서 다시 열어 주세요. 손가락이나 마우스로는 바로 칠 수 있습니다.';
let boot=false;
async function camera(){if(boot)return;boot=true;audio();$('camGo').disabled=true;const L=t=>$('load').textContent=t;try{L('카메라 사용을 허용해 주세요');try{sessionStorage.setItem('bodygolf-cam','1')}catch{}
  await Cam.open($('pip').querySelector('video'));try{sessionStorage.removeItem('bodygolf-cam')}catch{}
  const v=$('pip').querySelector('video');$('pip').style.aspectRatio=v.videoWidth+'/'+v.videoHeight;
  await Cam.load(p=>L(p<.97?`동작 인식 준비 중 ${Math.round(p*100)}% (처음 한 번, 약 14MB)`:'거의 다 됐습니다'));
  if($('help').hidden){Cam.stop();return}
  Cam.track&&(Cam.track.onended=()=>{if(mode=='cam'&&phase!='end')goHome('카메라가 꺼져 게임을 멈췄습니다.')});
  reader.lefty=lefty;ref=null;show('help',false);startRound('cam');navigator.wakeLock?.request('screen').catch(()=>{});
  Cam.start(v,$('pip').querySelector('canvas'),(t,p)=>{if(phase=='ready'||phase=='warm')reader.push(t,p)},e=>{console.error(e);goHome('동작 인식이 멈췄습니다. 다시 시작하거나 손가락으로 쳐 주세요.')});L('')}
 catch(e){console.error(e);Cam.stop();L(e.name=='NotAllowedError'||e.name=='SecurityError'?APP:e.name=='NotFoundError'?'연결된 카메라가 없습니다. 손가락이나 마우스로 칠 수 있습니다.':e.name=='NotReadableError'?'다른 앱이 카메라를 쓰고 있습니다. 그 앱을 닫고 다시 눌러 주세요.':'동작 인식을 불러오지 못했습니다. 연결을 확인하고 다시 눌러 주세요.')}
 finally{boot=false;$('camGo').disabled=false}}
// ---- 손가락 스윙
let g=null;const pad=()=>{const w=innerWidth,h=innerHeight;return{x:w/2,y:h*.6,L:Math.min(h*.24,230)}},set=(e,o)=>{for(const k in o)$(e).setAttribute(k,o[k])};
// 당길 거리는 시작한 자리 아래에 남은 공간에 맞춘다. 어디서 시작해도 끝까지 당기면 같은 힘이다
const room=y=>Math.min(pad().L,(innerHeight-y-6)*.92);
function drawPad(a,b){const L=a.L||pad().L;set('ps',{cx:a.x,cy:a.y});set('pf',{x1:a.x,y1:a.y-L*.6,x2:a.x,y2:a.y+L});set('pl',{x1:a.x,y1:a.y,x2:b.x,y2:b.y});set('pc',{cx:b.x,cy:b.y})}
const padIdle=()=>{const p=pad();drawPad(p,p)};
$('v').addEventListener('pointerdown',e=>{if(mode!='tap'||phase!='ready'||g)return;audio();const L=room(e.clientY);if(L<42){say('조금 위에서 시작하세요','노란 점을 잡고 아래로 당기면 됩니다');return}$('v').setPointerCapture(e.pointerId);g={L,up:0,id:e.pointerId,x:e.clientX,y:e.clientY,t0:e.timeStamp,lo:e.clientY,lx:e.clientX,tl:e.timeStamp,px:e.clientX,py:e.clientY,pt:e.timeStamp,vy:0};anim=null;drawPad(g,g);say('')});
$('v').addEventListener('pointermove',e=>{if(!g||e.pointerId!=g.id||phase!='ready')return;for(const q of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const L=g.L,dt=q.timeStamp-g.pt;if(dt>0)g.vy=(q.clientY-g.py)/dt;
  if(q.clientY>=g.lo){if(q.clientY>g.lo||!g.up){g.tl=q.timeStamp;g.lx=q.clientX}g.lo=q.clientY;g.up=0}
  // 꼭대기에서 멈춘 시간은 빼고, 실제로 밀어 올린 시간만 더한다
  else g.up+=Math.min(dt,g.up?45:16)*(q.clientY<g.y?(g.py-g.y)/Math.max(1,g.py-q.clientY):1);
  const pull=(g.lo-g.y)/L;if(pull>.18&&q.clientY<=g.y){const k=(g.y-g.py)/((q.clientY-g.py)||-1);release(g.px+(q.clientX-g.px)*k,g.up);return}
  g.px=q.clientX;g.py=q.clientY;g.pt=q.timeStamp}
 thWant=-150*cl((g.py-g.y)/g.L,0,1.1);drawPad(g,{x:g.px,y:Math.min(g.py,g.y+g.L*1.1)});wake()});
function release(x,up){const p=g,L=p.L,pull=(p.lo-p.y)/L,td=Math.max(35,up),v=(p.lo-p.y)/td,sg=lefty?-1:1;g=null;
 // 90%만 당겨도 온 힘으로 본다. 미는 속도는 거리를 조금만 바꾼다.
 // 구질은 처음 누른 점으로 얼마나 똑바로 돌아왔는지로 정한다. 당기는 속도는 따지지 않고, 아주 느리게 밀 때만 페이스가 조금 열린다
 const power=cl(pull/.9,.2,1.05)*cl((v/(L/300))**.22,.7,1.06),dead=(q,d)=>Math.sign(q)*Math.max(0,Math.abs(q)-d),tp=cl(Math.log(td/420),0,.45),ang=dead(Math.atan2(x-p.x,Math.max(150,p.lo-p.y))/D,4)*sg;
 const path=Math.round(cl(ang*.42,-7,7)*2)/2+0,face=Math.round(cl(path*.2+tp*9,-10,10)*2)/2+0;hit({path,face,v0:cl(57.7*power**.42,30,62),power,tp,lg:-ang/20,full:pull})}
const up=e=>{if(!g||e.pointerId!=g.id)return;const L=g.L;if(e.type=='pointerup'&&g.vy<-.25*L/200&&(g.lo-g.y)/L>.18){const dt=Math.min(200,(g.py-g.y)/-g.vy);release(g.px+(g.px-g.lx)*((g.py-g.y)/Math.max(8,g.lo-g.py)),g.up+dt);return}g=null;swingTo(0,250);padIdle()};
$('v').addEventListener('pointerup',up);$('v').addEventListener('pointercancel',up);
// 스페이스바: 누르는 동안 당기고, 놓으면 친다
let key=0;addEventListener('keydown',e=>{if(mode!='tap')return;if(phase=='ready'&&e.code=='Space'&&!/BUTTON|INPUT/.test(document.activeElement?.tagName)){e.preventDefault();if(!e.repeat){audio();key=performance.now();say('');swingTo(-150,900)}}else if(phase=='ready'&&e.code=='ArrowLeft')setAim(aim-1);else if(phase=='ready'&&e.code=='ArrowRight')setAim(aim+1)});
addEventListener('keyup',e=>{if(!key||e.code!='Space')return;e.preventDefault();const h=(performance.now()-key)/900;key=0;if(phase!='ready')return;const over=h>1.15?-(h-1.15):0,tp=cl(over,-1,0),face=Math.round(tp*16)/2+0;hit({path:0,face,v0:cl(60.4*cl(h,.15,1)**.5,28,60.4),power:cl(h,.15,1),tp,lg:0,full:h})});
// ---- 버튼
$('tap').onclick=()=>{audio();document.activeElement?.blur();startRound('tap')};
$('cam').onclick=()=>{audio();$('lefty').checked=lefty;$('load').textContent='';show('help');$('help').scrollTop=0};
$('camGo').onclick=camera;$('camNo').onclick=()=>{show('help',false);if(!mode)Cam.stop()};
$('lefty').onchange=e=>{lefty=e.target.checked;mem.set('lefty',lefty);W.setLefty(lefty);wake()};
$('next').onclick=next;$('quit').onclick=()=>goHome();$('home2').onclick=()=>goHome();
$('again').onclick=()=>{const m=shots[0]?.mode||'tap';shots=[];show('end',false);if(m=='tap')startRound('tap');else{goHome();show('help');$('load').textContent='';camera()}};
$('snd').onclick=()=>{sound=!sound;mem.set('sound',sound);audio();hud()};$('aL').onclick=()=>{setAim(aim-1);$('aL').blur()};$('aT').onclick=()=>{setAim(0);$('aT').blur()};$('aR').onclick=()=>{setAim(aim+1);$('aR').blur()};
// ---- 시작
function start(d){if(!W)return;W.camTo('home',{},true);th=thWant=-128;best();wake();
 if(d?.shots?.length){shots=d.shots;seed=d.seed;aim=d.aim||0;if(shots.length>=BALLS){show('home',false);finish()}else $('camNote').textContent=`치던 게임이 있습니다. ${shots.length+1}구부터 이어집니다.`}
 let back=false;try{back=sessionStorage.getItem('bodygolf-cam')=='1';sessionStorage.removeItem('bodygolf-cam')}catch{}
 if(back){$('lefty').checked=lefty;show('help');$('load').textContent='카메라 켜기를 한 번 더 눌러 주세요.'}}
(async()=>{try{const p=await window.claude?.use?.('permissions'),s=await p?.state?.('camera');if(s=='unavailable'||s?.state=='unavailable'){$('camNote').textContent=APP;$('tap').className='go';$('cam').className=''}}catch{}})();
window.__golf={get s(){return{phase,mode,shots,aim,wind,th,ref,warm}},W,reader,hit,ready,finish,draw(){W.pose(th);W.draw()}};
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??saved());
}
