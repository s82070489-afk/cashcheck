# CashCheck (MVP)

프리랜서가 여러 프로젝트의 계약금/선금/중도금/잔금 일정을 등록하고, "이번 달 얼마가 들어오는지", "누구 잔금이 밀렸는지"를 대시보드 하나로 확인하는 입금/현금흐름 관리 웹앱입니다.
서버·DB·계정·외부 API 없이 브라우저 `localStorage`만으로 동작하는 순수 HTML/CSS/JS(ES Modules) 앱입니다.

## 로컬에서 실행하기

빌드 도구는 필요 없지만, 코드가 `<script type="module">`로 여러 파일을 불러오기 때문에
**`index.html`을 더블클릭해서 `file://`로 직접 열면 브라우저 보안 정책(CORS) 때문에 모듈 로딩이 실패**합니다.
반드시 가벼운 로컬 서버를 통해 열어주세요.

```bash
cd cashcheck
python -m http.server 8000
```

또는 Node.js가 있다면:

```bash
cd cashcheck
npx serve .
```

이후 브라우저에서 `http://localhost:8000` 으로 접속합니다.

## 정적 호스팅 배포

빌드 과정이 전혀 없으므로 `cashcheck` 폴더를 그대로 올리면 끝입니다. (Vercel / Netlify / GitHub Pages 등)

## 데이터 저장 및 백업

모든 데이터(고객, 프로젝트, 결제 일정)는 브라우저의 `localStorage`에만 저장됩니다. 서버로 전송되지 않으며, 브라우저 데이터를 지우면 함께 삭제됩니다. 다른 기기·브라우저와는 동기화되지 않으니, 설정(하단 탭 "설정") 화면의 "JSON으로 내보내기"로 주기적으로 백업하세요. "JSON 불러오기"로 언제든 복원할 수 있습니다.

## 폴더 구조

```
cashcheck/
  index.html                 # 진입점 — 최소 마크업 + 스크립트 로드만
  css/
    base.css                  # 리셋, 색상/spacing 변수, 기본 타이포그래피
    layout.css                  # 앱 셸, 상단바/탭바, 그리드, 개요탭 2컬럼, 모달 배치
    components.css                # 카드(라이트/다크), 리스트, 뱃지, 버튼, 게이지, 탭, 폼
  data/
    schema.js                     # localStorage 스키마 버전 + 기본 구조
  js/
    main.js                        # 초기화 + 해시 라우팅 + 상단바/탭바
    state/
      store.js                      # 전역 상태 pub-sub 스토어
      storage.js                     # localStorage read/write, 내보내기/불러오기
    models/
      customer.js, project.js, payment.js   # 데이터 모델 + 유효성 검사 (+연체 판정)
    services/
      dashboardService.js            # 대시보드 지표, 재정 컨디션 점수(+하위지표), Today Focus
      scheduleService.js              # 입금 일정 연체/이번주/다음주 그룹 + 합계금액 계산
      reminderMessageService.js        # 독촉 메시지 톤별 문자열 템플릿 조합 (AI/서버 호출 없음)
      projectSearchService.js          # 프로젝트 검색/태그·중요도 필터/정렬 (클라이언트 사이드)
    views/
      dashboardView.js, projectListView.js, projectDetailView.js,
      paymentFormView.js, todayFocusView.js, settingsView.js,
      reminderMessageView.js           # 독촉 메시지 미리보기/톤 전환/복사 모달
      tagInputView.js                  # 태그 칩 입력 위젯 (프로젝트 등록/수정 공용)
    utils/
      date.js, currency.js, sanitize.js, id.js, icons.js, toast.js
```

## 기능 범위 (MVP)

1. 고객/프로젝트 등록 (고객 1명 : 프로젝트 N개) — 프로젝트명/설명/계약금액/상태(협의·진행중·완료)/중요도(일반·중요·긴급)/태그/기간
2. 프로젝트 상세 — 개요/결제 2탭
   - 개요: 좌(정보 폼 + 태그) / 우(상태 카드: 상태·중요도 드롭다운 + 일정 요약 + 저장) 2컬럼, 프로젝트 삭제(연쇄로 결제 회차도 삭제)
   - 결제: 분할 결제 회차(선금/중도금/잔금 등 자유 회차) 등록/수정, 입금 완료 체크
     — 연체 여부는 저장하지 않고 조회 시점마다 계산해 날짜가 바뀌면 자동 반영됩니다.
3. 프로젝트 목록 검색·필터·정렬 (`js/services/projectSearchService.js`, 클라이언트 사이드 전용)
   - 검색창에 입력 즉시(디바운스 250ms) 프로젝트명/고객명/태그를 동시 검색
   - 태그 필터(등록된 태그 자동 수집) + 중요도 필터(일반/중요/긴급) — 검색어와 AND 조건으로 함께 적용
   - 정렬: 최신순(기본) / 중요도순(긴급→중요→일반), 결과 없을 때 빈 상태 메시지
   - 태그는 자유 입력 칩(쉼표/Enter로 추가, X로 삭제, 중복 자동 무시, 최대 10개) — `js/views/tagInputView.js`
   - 예전 데이터(태그/중요도 필드가 없던 시절)를 불러와도 자동으로 "일반"/빈 태그로 정규화되어 에러 없이 동작 (`normalizeProject`)
4. CFO 대시보드
   - 헤더 바로 아래 2단 그리드: 좌측 "이번 달 현금 컨디션" 히어로 카드(그라데이션 아이콘 배지 + 그라데이션 텍스트 금액 + 바이올렛→그린 그라데이션 바 게이지 + 하위 지표 3개(미수금 비율/연체 건수/입금률) + 상태 배지(건강/주의/위험)), 우측 "신경 쓸 항목" 카드(경고 삼각형 아이콘 + 연체/종료임박 항목을 칩 형태로 세로 나열, 연체=로즈레드 아이콘·종료임박=바이올렛 아이콘)
   - 보조 지표 4개(입금 완료/미수금 총액/연체 거래처/이번 주 입금 예정)를 히어로 그리드 아래에 균일한 카드로 배치
   - 입금 일정(캘린더 아이콘): 세로 리스트 대신 가로 스크롤 카드 — 각 카드는 상태 태그(연체일수 또는 "예정") + 프로젝트명 + 예정일 + 금액(연체=로즈레드, 정상=그린)을 표시, 연체 카드에는 그라데이션 필 "메시지 만들기" 버튼
5. 데이터 내보내기/불러오기: JSON 파일 다운로드/업로드 (서버 전송 없음)
6. 입금 독촉 메시지 자동 생성: 연체 항목(대시보드 입금 일정 · 프로젝트 상세 결제 탭)의 "메시지 만들기" 버튼으로 고객명/금액/연체일수를 채운 문구를 미리보기
   - 연체일수 구간별 3가지 톤(1~7일 정중한 리마인드 / 8~20일 기본 독촉 / 21일 이상 최종 요청) 자동 선택, 언제든 다른 톤으로 전환 가능
   - 생성형 AI·서버 호출 없이 문자열 템플릿 조합으로만 동작 (`js/services/reminderMessageService.js`)
   - "복사하기"로 클립보드 복사 후 카톡/메일 등에 그대로 붙여넣기 (앱에서 직접 발송하지 않음)

## 디자인

- 글래스모피즘 디자인. 페이지 배경은 라벤더/민트/핑크 블롭이 섞인 그라데이션(`--page-gradient`, `background-attachment: fixed`)이고, 모든 카드(헤더·히어로·신경쓸항목·입금일정 등)는 반투명 유리 카드(`--glass-bg: rgba(255,255,255,0.55)` + `backdrop-filter: blur(20px)` + `--glass-border`/`--glass-shadow`, `border-radius: 22px`)로 통일 — 과거의 점선(dashed) 영수증 절취선 카드 스타일은 완전히 폐기
- 메인 텍스트는 딥 인디고(`--color-text-primary: #241F42`), 보조 텍스트는 `rgba(36,31,66,0.6)`
- 브랜드는 단색이 아니라 그라데이션(`--gradient-brand: linear-gradient(135deg, #6C5CE7, #4B3FCB)`) — 버튼 채움·아이콘 배지 배경에 사용. 히어로 금액은 별도로 `--gradient-brand-text`(90deg, #4B3FCB→#6C5CE7)를 `background-clip: text`로 입혀 그라데이션 텍스트 처리
- 상태 색상: 입금완료·긍정=그린(`--color-success: #12B886`), 연체·경고=로즈레드(`--color-danger: #F0506E`) 하나로 통일, 그 외 주의·강조 톤은 전부 브랜드 바이올렛(`--color-primary: #6C5CE7`)으로 수렴, 중립 칩/배지는 옅은 바이올렛 틴트 배경
- 아이콘은 전부 인라인 SVG 라인 아이콘(stroke-width 2, round cap/join, `js/utils/icons.js`)으로 통일 — 로고 옆 지갑/체크 아이콘(그라데이션 stroke), 히어로 카드의 상승 그래프 아이콘(40×40px 그라데이션 배지), "신경 쓸 항목" 옆 경고 삼각형, "입금 일정" 옆 캘린더 아이콘
- 폰트는 Pretendard(CDN)만 사용 — 이전에 썼던 모노스페이스 숫자 폰트는 폐기하고 굵은 sans-serif 숫자로 통일 (`font-variant-numeric: tabular-nums`는 자릿수 정렬을 위해 유지)
- CTA 버튼(`.btn-primary`, "메시지 만들기" 등)은 그라데이션 필 버튼(`--gradient-brand` 배경 + `box-shadow: 0 6px 16px rgba(76,63,197,0.3)`)
- 레이아웃: 좌측 고정 사이드바를 폐기하고 상단 헤더(로고 + 홈/프로젝트/설정 텍스트 네비게이션)도 다른 카드와 동일한 글래스 카드로 처리. 본문은 헤더 바로 아래로 이어지는 가로형 와이드 구조(`--main-max-width: 1080px`) 유지
  - 헤더 바로 아래 2단 그리드(좌 1.3fr : 우 1fr) — 좌측 "이번 달 현금 컨디션" 히어로 카드, 우측 "신경 쓸 항목" 카드(둘 다 동일한 글래스 스타일, 다크 카드 아님)
  - 그 아래 보조 지표 4개 → 입금 일정 가로 스크롤 카드
  - 프로젝트 목록은 카드 그리드(데스크톱 3열), 화면이 좁아지면 2열 → 1열로 자동 축소
  - 모달·팝업도 동일한 글래스 스타일이며, 오버레이 배경 자체에 `backdrop-filter: blur(8px)`를 적용해 뒤 화면이 은은하게 블러 처리됨
- 설정 화면에 "서버 없이 이 브라우저에만 저장" 안내를 옅은 회색 텍스트 + 아이콘으로 노출 (안심시키는 톤, 경고 아님)

## 보안/안전

- 사용자 입력 텍스트는 `js/utils/sanitize.js`의 `escapeHtml()`을 거쳐서만 화면에 렌더링합니다 (XSS 방지).
- `eval`, `new Function`, 동적 `<script>` 삽입을 사용하지 않습니다.
- 데이터 저장/조회에는 `fetch` 등 외부 네트워크 요청이 전혀 없습니다 (완전 오프라인). 다만 `index.html`에서 Pretendard 폰트를 jsDelivr CDN(`cdn.jsdelivr.net`)에서 불러오므로, 이 폰트 요청 하나만은 네트워크가 필요합니다 — 네트워크가 없으면 시스템 폰트로 자연스럽게 대체됩니다.
- 저장 데이터에 `schemaVersion` 필드를 포함해 향후 구조 변경 시 마이그레이션이 가능하도록 설계했습니다 (`js/state/storage.js`의 `migrate()`).
- `css/base.css`에 `[hidden]{display:none!important}` 전역 규칙을 포함해, 컴포넌트의 `display:flex` 등이 네이티브 `hidden` 속성을 덮어쓰지 않도록 방지했습니다.
