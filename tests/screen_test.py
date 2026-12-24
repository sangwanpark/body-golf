# 화면을 돌렸을 때의 안내 점과, 폰 가로 화면에서 가려지는 것이 없는지, 새로고침 뒤 이어하기를 확인한다.
# 준비: pip install playwright && playwright install chromium
# 실행: python3 tests/screen_test.py
import functools, http.server, os, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
SHOT = "__golf.hit({path:1,face:0,v0:60,power:1,tp:0,lg:0})"
PAD = "Math.abs(+ps.getAttribute('cx')-innerWidth/2)<1&&Math.abs(+ps.getAttribute('cy')-innerHeight*.6)<1"
errors = []


def ok(name, good):
    assert good, name
    print("통과", name)


with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 390, "height": 800})
    pg.set_default_timeout(60000)
    pg.on("pageerror", lambda e: errors.append(str(e)))

    def ready():
        pg.wait_for_function("window.__golf && __golf.W")
        pg.evaluate("window.draw3d??=__golf.W.draw;__golf.W.draw=()=>{}")  # 그리기는 느리고 여기서는 필요 없다

    pg.goto(f"http://127.0.0.1:{srv.server_port}/index.html")
    ready()
    pg.set_viewport_size({"width": 667, "height": 375})
    ok("가로 첫 화면이 잘리지 않는다", pg.evaluate("pick.getBoundingClientRect().bottom<=innerHeight&&pick.getBoundingClientRect().top>=document.querySelector('#home p').getBoundingClientRect().bottom"))
    pg.set_viewport_size({"width": 390, "height": 800})
    pg.click("#tap")
    ok("세로 화면 안내 점", pg.evaluate(PAD))
    pg.set_viewport_size({"width": 800, "height": 390})
    pg.wait_for_function(PAD, timeout=5000)
    ok("가로로 돌리면 안내 점도 따라온다", True)
    # 당기는 중에 화면 크기가 바뀌어도 스윙이 끊기지 않는다
    pg.mouse.move(400, 200)
    pg.mouse.down()
    pg.mouse.move(400, 260)
    pg.set_viewport_size({"width": 800, "height": 380})
    pg.wait_for_timeout(300)
    ok("당기는 중에는 시작점을 지킨다", pg.evaluate("+ps.getAttribute('cy')") == 200)
    pg.mouse.up()

    pg.evaluate(f"__golf.ready();{SHOT};__golf.ready();{SHOT}")
    before = pg.evaluate("__golf.s.shots.map(s=>[s.pt,s.total])")
    # 왼쪽, 가운데, 오른쪽으로 간 공 모두 거리표가 결과 카드에 가리지 않아야 한다
    pg.set_viewport_size({"width": 667, "height": 375})
    ok("가로 화면에서 조준 버튼이 공을 가리지 않는다", pg.evaluate("tools.hidden=false,aL.getBoundingClientRect().left>innerWidth/2+20"))
    pg.evaluate("tools.hidden=true;document.getElementById('card').hidden=false")
    for x in (-25, 0, 25):
        ok(f"가로 결과 카드가 공을 가리지 않는다 (좌우 {x}m)", pg.evaluate("""x=>{const W=__golf.W;W.mark([x,0,-200],'200m');W.camTo('land',{end:[x,0,-200]},true);draw3d();
          const a=document.querySelector('.t.f').getBoundingClientRect(),b=document.getElementById('card').getBoundingClientRect();return a.width>0&&a.right<b.left&&a.left>=0}""", x))
    pg.reload()
    ready()
    ok("새로고침해도 친 공이 남는다", pg.evaluate("__golf.s.shots.map(s=>[s.pt,s.total])") == before and len(before) == 2)
    ok("이어진다고 알려 준다", "3구부터" in pg.inner_text("#camNote"))
    pg.click("#tap")
    ok("3구부터 이어진다", pg.inner_text("#cnt") == "3/10구")
    pg.click("#quit")
    pg.reload()
    ready()
    ok("나가기를 누르면 처음부터", pg.evaluate("__golf.s.shots.length") == 0)
    pg.evaluate("sessionStorage.setItem('bodygolf-round','{깨짐')")
    pg.reload()
    ready()
    ok("저장이 깨져도 시작된다", pg.evaluate("__golf.s.phase") == "home")
    ok("화면 오류 없음", not errors)
    b.close()
