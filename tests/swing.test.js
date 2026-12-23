// 실행: node tests/swing.test.js   (비거리, 구질, 카메라 스윙 판정을 화면 없이 확인)
require('../physics.js');require('../swing.js');
const assert=require('assert'),{flight,shape,lie}=Physics,{SwingReader,calibrate,toShot}=Swing;
const ok=(n,f)=>{f();console.log('통과',n)};
ok('보통 스윙 캐리 약 200m',()=>{const r=flight({v0:60.4});assert(Math.abs(r.carry-200)<=4,r.carry);assert(Math.abs(r.side)<1)});
ok('페이스가 궤도보다 열리면 오른쪽, 닫히면 왼쪽',()=>{assert(flight({face:3,v0:60}).side>5);assert(flight({face:-3,v0:60}).side<-5);assert(/슬라이스|페이드/.test(shape(-4,0,60).name));assert(/훅|드로우/.test(shape(4,0,60).name))});
ok('뒷바람은 길게, 맞바람은 짧게',()=>{const a=w=>flight({v0:60,wz:w}).total;assert(a(-3)>a(0)&&a(0)>a(3))});
ok('코스 판정',()=>{assert.equal(lie(0,-250),'green');assert.equal(lie(0,-150),'fairway');assert.equal(lie(31,-160),'bunker');assert.equal(lie(90,-150),'ob')});
// 인체 모형 영상에서 실제 인식 모델로 얻은 관절값: 같은 스윙 3번, 서두른 스윙, 상체가 쏠린 스윙, 느린 스윙
const {raw}=require('./recorded-joints.json'),map=[0,11,12,15,16,23,24];
for(const step of[1,2])ok(`녹화한 스윙 6번 판정 (초당 ${30/step}장)`,()=>{const h=[],R=new SwingReader({hit:x=>h.push(x)});raw.forEach((r,i)=>{if(i%step)return;const P=[];map.forEach((n,j)=>P[n]=r&&{x:r[j][0],y:r[j][1],v:r[j][2]});R.push(i*1000/30,r&&P)});
 assert.equal(h.length,6);const s=h.map(x=>toShot(x,calibrate(h.slice(0,2))));for(const i of[0,1,2])assert(Math.abs(s[i].face)<=1&&Math.abs(s[i].path)<=1);assert(s[3].face>0,'서두르면 열림');assert(s[4].path<0,'쏠리면 아웃-인');assert(s[5].v0<s[2].v0,'느리면 짧음')});
