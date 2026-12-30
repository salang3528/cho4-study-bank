# 🎓 초4 학습 탐험대 (`cho4-study-bank`)

> **대한민국 2022 개정 교육과정** 초등학교 4학년 전과목(국어 · 수학 · 사회 · 과학 · 영어 · 도덕·융합) 상·중·하 문제은행 & AI 학습 코칭 웹 앱

아이들은 **게임처럼 재미있게**, 엄마·아빠는 **학습 현황과 어려운 심화 문제 해설을 한눈에** 확인할 수 있도록 만든 정적 웹 애플리케이션입니다. 별도 서버나 빌드 과정 없이 **GitHub + Netlify**로 1분 만에 무료 배포할 수 있습니다.

---

## ✨ 주요 기능

1. **🇰🇷 2022 개정 초등 4학년 전과목 교육과정 로드맵**
   - 1학기 · 2학기 전 단원 목차와 학습 요약, **엄마·아빠 단원별 지도 팁** 제공
   - 수학(12단원), 국어(12단원), 사회(6단원), 과학(8단원), 영어(6영역), 도덕·융합(4단원) 수록
2. **🎯 상 · 중 · 하 3단계 난이도 & 총 315문제 (전과목 각 52~55문제) + 무한 수학 생성기**
   - 🌱 **하 (개념 다지기)** · 🔥 **중 (유형 익히기)** · 🚀 **상 (심화 도전)**
   - 수학 55 · 국어 52 · 사회 52 · 과학 52 · 영어 52 · 도덕·융합 52 = **총 315문항** 수록
   - 저작권 안전한 100% 창작 커리큘럼 문항 + 수학·과학·사회 시각화 도표(SVG) 수록
   - **2단계 힌트 → 차근차근 쉬운 풀이 과정 → 엄마·아빠 지도 팁**
   - **♾️ 수학 무한 연산 생성기**로 큰 수·각도·곱셈·나눗셈·소수 문제를 무한대로 연습
3. **🤖 별이 AI 선생님 (하이브리드 AI 튜터)**
   - **기본 내장 스마트 AI 코치 (API 키 없이 100% 무료)**: 오답·정답률 기반 맞춤 문제 추천, 단계별 쉬운 설명, 엄마·아빠 설명 대본, 학부모 AI 진단 리포트 & 칭찬 문구 자동 생성
   - **선택형 Gemini API 연동**: 설정에서 무료 Gemini API 키를 입력하면 실시간 대화형 AI 튜터로 확장 가능
4. **🎮 스스로 풀고 싶게 만드는 게이미피케이션**
   - **오늘의 3분 미션** (5문제 풀고 보물상자 오픈)
   - **⚔️ 과목별 보스전 챌린지** (각도 드래곤, 맞춤법 도깨비 등 6종 보스 격파)
   - XP · 레벨업 · 아바타 진화(새싹 → 다람쥐 → 부엉이 → 여우 → 드래곤 → 우주대장) · 배지 · 효과음 & 폭죽
5. **👨‍👩‍👧‍👦 엄마·아빠 확인실 (학부모 전용 모드)**
   - 과목별·난이도별 성취도 그래프 & 자동 오답노트
   - **어려운 문제(상) 미리 체험 & 쉬운 해설 열람실**
   - **🖨️ 인쇄용 A4 미니 시험지 + 정답·해설지 PDF 출력**

---

## 🚀 GitHub 업로드 & Netlify 무료 배포 방법 (1분 완성)

### 1단계: GitHub 저장소 만들기
1. [GitHub](https://github.com/new)에서 새 저장소(Repository)를 생성합니다.
   - 추천 저장소 이름: **`cho4-study-bank`** (또는 `korea-grade4-study-bank`)
   - Public 선택 후 `Create repository` 클릭
2. 프로젝트 폴더에서 아래 명령어를 실행해 푸시합니다:
   ```bash
   git remote add origin https://github.com/salang3528/cho4-study-bank.git
   git branch -M main
   git push -u origin main
   ```

### 2단계: Netlify 배포하기 (둘 중 편한 방법 선택)
- **방법 A (GitHub 자동 연동 — 추천)**
  1. [Netlify](https://app.netlify.com) 로그인 → **Add new site** → **Import an existing project** → **GitHub** 선택
  2. `cho4-study-bank` 저장소 선택
  3. 설정은 `netlify.toml`이 자동 인식합니다 (`Publish directory: .`, Build command 비워둠) → **Deploy site** 클릭!
  4. 이후 GitHub에 새 문제를 추가해 푸시할 때마다 사이트가 자동으로 업데이트됩니다.
- **방법 B (초간단 드래그 앤 드롭)**
  1. [Netlify Drop](https://app.netlify.com/drop) 접속
  2. `cho4-study-bank` 폴더 전체를 브라우저에 끌어다 놓으면 즉시 URL이 생성됩니다!

---

## 📁 폴더 구조

```text
cho4-study-bank/
├── index.html             # 메인 앱 HTML
├── netlify.toml           # Netlify 배포 설정
├── css/
│   └── style.css          # 학생·학부모 UI + A4 인쇄용 스타일
└── js/
    ├── app.js             # 메인 앱 컨트롤러
    ├── aiCoach.js         # 별이 AI 선생님 (오프라인 코치 + Gemini 선택 연동)
    ├── mathGenerator.js   # 초4 수학 무한 연산 문제 생성기
    ├── storage.js         # 로컬 저장소 (XP, 배지, 오답노트, 학습 기록)
    ├── sound.js           # Web Audio 효과음 엔진
    └── data/
        ├── curriculum.js  # 2022 개정 초4 전과목 교육과정 메타데이터
        ├── math.js / math_more.js         # 수학 문제은행 (55문제)
        ├── korean.js / korean_more.js     # 국어 문제은행 (52문제)
        ├── social.js / social_more.js     # 사회 문제은행 (52문제)
        ├── science.js / science_more.js   # 과학 문제은행 (52문제)
        ├── english.js / english_more.js   # 영어 문제은행 (52문제)
        └── moral.js / moral_more.js       # 도덕·창의융합 문제은행 (52문제)
```

> **💡 새 문제 추가하기**: `js/data/math.js` 등 과목별 파일에 동일한 형식의 객체만 추가하면 자동으로 문제은행·보스전·인쇄용 시험지에 반영됩니다!
