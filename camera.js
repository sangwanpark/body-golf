// 카메라를 켜고 관절을 찾는다. 모델 파일은 이 페이지와 함께 저장돼 있어 영상이 밖으로 나가지 않는다.
(function(g){
const FILES=[['pose_solution_simd_wasm_bin.wasm',6.1],['model.js',3.8],['assets.js',4],['graph.js',.01]];
const BONES=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
let pose=null,stream=null,run=0,onPts=null;
const script=src=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>no(new Error('load '+src));document.head.append(e)});
async function load(progress){
 if(pose)return;
 const all=FILES.reduce((a,f)=>a+f[1]*1e6,0);let got=0;
 // 먼저 받아 두면 진행률을 보여 줄 수 있고, 뒤에서는 브라우저가 저장한 파일을 다시 쓴다
 for(const[f]of FILES){const r=await fetch('pose/'+f);if(!r.ok)throw new Error('load '+f+' '+r.status);const rd=r.body.getReader();for(;;){const{done,value}=await rd.read();if(done)break;got+=value.length;progress(Math.min(.97,got/all))}}
 const url={};
 for(const f of['model.js','assets.js','graph.js'])await script('pose/'+f);
 for(const n in g.POSE_FILES){const b=atob(g.POSE_FILES[n]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);url[n]=URL.createObjectURL(new Blob([u]))}
 g.POSE_FILES=null;
 if(!g.Pose)await script('pose/pose.js');
 const p=new g.Pose({locateFile:f=>{if(f.startsWith('pose_solution_wasm'))throw new Error('nosimd');return url[f]||'pose/'+f}});
 p.setOptions({modelComplexity:0,smoothLandmarks:false,enableSegmentation:false,minDetectionConfidence:.5,minTrackingConfidence:.4});
 p.onResults(r=>onPts&&onPts(r.poseLandmarks));
 await p.initialize();
 const c=document.createElement('canvas');c.width=64;c.height=64;c.getContext('2d').fillRect(0,0,64,64);await p.send({image:c}); // 첫 계산은 느려서 미리 한 번
 pose=p;progress(1)}
async function open(video){
 if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(new Error('none'),{name:'NotAllowedError'});
 stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:60}}});
 video.srcObject=stream;await video.play()}
function start(video,overlay,cb,fail){
 const id=++run,x=overlay.getContext('2d');let busy=false,bad=0,last=-1;
 const step=async(now,meta)=>{if(id!==run)return;const t=meta&&meta.mediaTime!=null?meta.mediaTime*1000:performance.now();
  if(!busy&&video.readyState>=2&&t!==last){busy=true;last=t;let L=null;onPts=l=>L=l||null;try{await pose.send({image:video});bad=0}catch(e){if(++bad>5){fail(e);return}}busy=false;if(id!==run)return;
   const w=video.videoWidth,h=video.videoHeight,k=w/h;if(overlay.width!==w){overlay.width=w;overlay.height=h}x.clearRect(0,0,w,h);
   if(L){x.lineWidth=w/70;x.lineCap='round';x.strokeStyle='#ffd21f';for(const[a,b]of BONES){const p=L[a],q=L[b];if(Math.min(p.visibility,q.visibility)<.3)continue;x.beginPath();x.moveTo(p.x*w,p.y*h);x.lineTo(q.x*w,q.y*h);x.stroke()}}
   cb(t,L&&L.map(p=>({x:p.x*k,y:p.y,v:p.visibility})))}
  next()};
 const next=()=>{if(id!==run)return;video.requestVideoFrameCallback?video.requestVideoFrameCallback(step):requestAnimationFrame(step)};
 next()}
function stop(){run++;stream?.getTracks().forEach(t=>t.stop());stream=null}
g.Cam={load,open,start,stop,get on(){return!!stream},get track(){return stream?.getVideoTracks()[0]}};
})(self);
