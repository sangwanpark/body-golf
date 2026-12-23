# 몸으로 치는 골프 (No 슬라이스)

**바로 하기:** https://sangwanpark.github.io/body-golf/

카메라 앞에서 빈손으로 스윙하면 공이 날아가는 3D 드라이버 게임입니다. 카메라가 없으면 마우스나 손가락으로 당겼다 밀어 칩니다.

## 하는 법

- **마우스·손가락:** 화면을 누른 채 아래로 당겼다가, 처음 누른 점으로 곧게 밀어 올립니다.
- **카메라:** 휴대폰이나 웹캠에서 2~3m 떨어져 마주 보고 섭니다. "삑" 소리가 나면 스윙합니다. 처음 두 번은 몸풀기입니다.
- **조준:** 아래쪽 화살표나 키보드 좌우 화살표로 바꿉니다. 가운데 글자를 누르면 정면으로 돌아옵니다.

보통 마우스 스윙의 캐리는 약 200m입니다. 10구를 치면 점수와 공이 멈춘 자리 지도가 나옵니다.

## 내 컴퓨터에서 실행

빌드 과정이 없습니다. 파일을 직접 열지 말고 간단한 서버로 실행하세요.

```
python3 -m http.server 8000
```

브라우저에서 http://localhost:8000 을 엽니다. 인터넷에 올릴 때는 카메라 때문에 https 주소가 필요합니다.

## 파일 구성

| 파일 | 하는 일 |
|---|---|
| `index.html` | 화면 구성과 글자, 모양 |
| `game.js` | 진행, 마우스·손가락 조작, 점수 |
| `swing.js` | 관절 좌표에서 스윙을 읽고 구질로 바꾸기 |
| `camera.js` | 카메라 켜기와 관절 찾기 |
| `physics.js` | 공의 비행, 바운드, 떨어진 곳 판정 |
| `scene.js` | 코스, 나무, 빛, 카메라 움직임 |
| `golfer.js`, `body.js` | 골퍼의 움직임과 몸 모양 |
| `pose/` | 동작 인식 모델 |
| `tests/`, `tools/` | 시험과 골퍼 몸 만들기 도구 |

비거리는 `game.js`의 `release` 함수(마우스)와 `swing.js`의 `toShot` 함수(카메라)에서 바꿉니다.

## 알아둘 점

- 카메라 영상은 기기 안에서만 처리하고, 저장하거나 보내지 않습니다.
- 페이스와 궤도 값은 몸동작을 게임 규칙으로 바꾼 추정치입니다. 실제 클럽을 잰 값이 아닙니다.

## 사용한 오픈소스

- [three.js](https://threejs.org) r128, MIT License
- [MediaPipe Pose](https://www.npmjs.com/package/@mediapipe/pose), Apache License 2.0 (`pose/APACHE-2.0.txt`)
- [MakeHuman](https://github.com/makehumancommunity/makehuman) 인체 데이터, CC0 1.0
