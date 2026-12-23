# 사람처럼 흔들리는 마우스 스윙 600번을 흉내 내 구질과 캐리의 분포를 잰다.
# 준비: pip install playwright && playwright install chromium
# 실행: python3 tests/mouse_sim.py
# 기대: 캐리 중간값 약 200m, 드로우와 페이드가 비슷하고 훅·슬라이스는 거의 없음
import functools, http.server, os, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
SIM = r"""()=>{const el=document.querySelector('#v');el.setPointerCapture=()=>{};let sd=11;const R=()=>(sd=sd*16807%2147483647)/2147483647,N=()=>Math.sqrt(-2*Math.log(R()+1e-9))*Math.cos(6.283*R()),out={};
 const G={'보통 (당김 0.5~0.9초, 밂 0.1~0.2초)':[500,900,90,200],'천천히 당겨 빠르게':[900,1500,60,130],'짧고 빠르게':[250,450,70,150],'느긋하게':[700,1200,220,380]};
 for(const k in G){const[a,b,c,d]=G[k],C={},S=[],F=[];for(let i=0;i<150;i++){__golf.s.shots.length=0;__golf.ready();const y0=innerHeight*(.5+.42*R()),x0=innerWidth/2+N()*60,L=Math.min(Math.min(innerHeight*.24,230),(innerHeight-6-y0))*(.9+.1*R()),tb=a+(b-a)*R(),td=c+(d-c)*R(),sl=N()*14,off=N()*11;let T=1000;
  const ev=(n,x,y)=>{const e=new PointerEvent(n,{pointerId:1,clientX:x,clientY:y,bubbles:true});Object.defineProperty(e,'timeStamp',{value:T});el.dispatchEvent(e)};
  ev('pointerdown',x0,y0);const n=Math.max(4,Math.round(tb/10));for(let j=1;j<=n;j++){T+=tb/n;const q=j/n;ev('pointermove',x0+sl*q,y0+L*(1-Math.cos(q*Math.PI))/2)}if(R()<.4)T+=R()*250;const m=Math.max(4,Math.round(td/8));for(let j=1;j<=m+4;j++){T+=td/m;const q=j/m;ev('pointermove',x0+sl+(off-sl)*q,y0+L*(1-q*q*.5-q*.5))}
  const s=__golf.s.shots.at(-1);if(!s){C['안 맞음']=(C['안 맞음']||0)+1;continue}const t=/훅/.test(s.name)?'훅':/슬라이스/.test(s.name)?'슬라이스':/드로우/.test(s.name)?'드로우':/페이드/.test(s.name)?'페이드':'곧은 공';C[t]=(C[t]||0)+1;S.push(s.carry);F.push(/fairway|green/.test(s.lie))}
  S.sort((x,y)=>x-y);out[k]=Object.entries(C).sort((x,y)=>y[1]-x[1]).map(([n,v])=>n+' '+Math.round(v/1.5)+'%').join(', ')+' | 캐리 '+Math.round(S[15])+'~'+Math.round(S[S.length-16])+'m 중간 '+Math.round(S[S.length>>1])+' | 안착 '+Math.round(F.filter(Boolean).length/F.length*100)+'%'}return out}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 1100, "height": 750})
    pg.set_default_timeout(180000)
    pg.on("pageerror", lambda e: print("오류:", e))
    pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html")
    pg.wait_for_function("window.__golf && __golf.W")
    pg.click("#tap")
    pg.evaluate("__golf.W.draw=()=>{};__golf.W.camTo=()=>{}")
    for k, v in pg.evaluate(SIM).items():
        print(k, "→", v)
    b.close()
