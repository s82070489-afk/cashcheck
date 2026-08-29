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
      dashboardService.js            # 대시보드 지표, Cash Health Score(+하위지표), Today Focus
      scheduleService.js              # 입금 일정 연체/이번주/다음주 그룹 + 합계금액 계산
      reminderMessageService.js        # 독촉 메시지 톤별 문자열 템플릿 조합 (AI/서버 호출 없음)
    views/
      dashboardView.js, projectListView.js, projectDetailView.js,
      paymentFormView.js, todayFocusView.js, settingsView.js,
      reminderMessageView.js           # 독촉 메시지 미리보기/톤 전환/복사 모달
    utils/
      date.js, currency.js, sanitize.js, id.js, icons.js, toast.js
```

## 기능 범위 (MVP)

1. 고객/프로젝트 등록 (고객 1명 : 프로젝트 N개) — 프로젝트명/설명/계약금액/상태(협의·진행중·완료)/기간
2. 프로젝트 상세 — 개요/결제 2탭
   - 개요: 좌(정보 폼) / 우(상태 카드: 상태 드롭다운 + 일정 요약 + 저장) 2컬럼, 프로젝트 삭제(연쇄로 결제 회차도 삭제)
   - 결제: 분할 결제 회차(선금/중도금/잔금 등 자유 회차) 등록/수정, 입금 완료 체크
     — 연체 여부는 저장하지 않고 조회 시점마다 계산해 날짜가 바뀌면 자동 반영됩니다.
3. CFO 대시보드
   - Cash Health Score: 원형 게이지 + 상태 라벨(건강/주의/위험) + 하위 지표 3개(미수금 비율/연체 건수/입금률)
   - 핵심 지표 카드 5개: 이번 달 예상 매출/입금 완료, 미수금 총액, 연체 거래처 수, 이번 주 입금 예정
   - Today Focus: 다크 카드로 다른 카드와 시각적 대비, 연체(빨강)·종료임박(주황) 항목을 심각도순 최대 5개
   - 입금 일정: 연체/이번 주/다음 주 그룹 헤더(건수+합계금액) + 개별 항목(연체는 빨간 점 표시)
4. 데이터 내보내기/불러오기: JSON 파일 다운로드/업로드 (서버 전송 없음)
5. 입금 독촉 메시지 자동 생성: 연체 항목(대시보드 입금 일정 · 프로젝트 상세 결제 탭)의 "메시지 만들기" 버튼으로 고객명/금액/연체일수를 채운 문구를 미리보기
   - 연체일수 구간별 3가지 톤(1~7일 정중한 리마인드 / 8~20일 기본 독촉 / 21일 이상 최종 요청) 자동 선택, 언제든 다른 톤으로 전환 가능
   - 생성형 AI·서버 호출 없이 문자열 템플릿 조합으로만 동작 (`js/services/reminderMessageService.js`)
   - "복사하기"로 클립보드 복사 후 카톡/메일 등에 그대로 붙여넣기 (앱에서 직접 발송하지 않음)

## 디자인

- 배경은 흰색이 아닌 아주 옅은 웜그레이 톤(`--color-bg: #FAFAF9`), 카드는 순백 + 얇은 테두리 + 아주 옅은 그림자
- 브랜드 포인트 컬러는 오렌지(`--color-primary: #FF6B1A`) — 사이드바 활성 항목, 주요 버튼, "이번 달 예상 매출" 같은 강조 숫자 등 CTA·강조 요소에만 집중적으로 사용
- 상태를 나타내는 색(초록=양호, 빨강=연체/위험, 주황빛 앰버=임박/주의, 게이지 링·배지)은 오렌지로 바꾸지 않고 기존 의미 그대로 유지 — 브랜드색과 상태색이 섞이지 않도록 구분
- 유일한 예외인 Today Focus만 다크(차콜) 카드로 대비를 줌
- 폰트는 Pretendard(CDN)를 우선 적용하고, 금액·숫자 표시 요소는 `font-variant-numeric: tabular-nums`로 자릿수가 흔들리지 않게 처리
- 데스크톱 대시보드 스타일: 좌측 고정 사이드바(220px, 홈/프로젝트/설정) + 우측 메인 영역(가변 폭, max-width 1200px)
  - 대시보드는 Cash Health Score(좌, 좁게) + 핵심 지표 그리드(우, 2~3열), 그 아래 Today Focus(좌) + 입금 일정(우) 2컬럼
  - 프로젝트 목록은 카드 그리드(2~3열), 화면이 좁아지면 자동으로 1열 스택 + 사이드바가 상단 고정 바로 전환 (모바일 접근 유지)
- 사이드바 하단과 설정 화면에 "서버 없이 이 브라우저에만 저장" 안내를 옅은 회색 텍스트 + 아이콘으로 노출 (안심시키는 톤, 경고 아님)

## 보안/안전

- 사용자 입력 텍스트는 `js/utils/sanitize.js`의 `escapeHtml()`을 거쳐서만 화면에 렌더링합니다 (XSS 방지).
- `eval`, `new Function`, 동적 `<script>` 삽입을 사용하지 않습니다.
- 데이터 저장/조회에는 `fetch` 등 외부 네트워크 요청이 전혀 없습니다 (완전 오프라인). 다만 `index.html`에서 Pretendard 폰트를 jsDelivr CDN(`cdn.jsdelivr.net`)에서 불러오므로, 이 폰트 요청 하나만은 네트워크가 필요합니다 — 네트워크가 없으면 시스템 폰트로 자연스럽게 대체됩니다.
- 저장 데이터에 `schemaVersion` 필드를 포함해 향후 구조 변경 시 마이그레이션이 가능하도록 설계했습니다 (`js/state/storage.js`의 `migrate()`).
- `css/base.css`에 `[hidden]{display:none!important}` 전역 규칙을 포함해, 컴포넌트의 `display:flex` 등이 네이티브 `hidden` 속성을 덮어쓰지 않도록 방지했습니다.
