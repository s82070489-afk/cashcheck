// "그래프" 탭 — 독립 페이지. 시계열 지표 요약 카드 그리드(클릭해서 선택) + 선택한 지표의 상세
// 차트(Chart.js) + 별도 섹션의 도넛 2개(프로젝트 상태 분포 / 결제 상태 분포, 둘 다 시계열이 아닌
// 현재 스냅샷 1개)를 2열로 나란히 보여준다.
// 시계열 지표는 METRICS 배열로, 도넛은 DONUTS 배열로 관리한다 — 나중에 늘리려면 배열에 항목만
// 추가하면 된다 (트렌드 시계열은 trendService.js에, 값 포맷은 각 지표/도넛 정의 안에 함께 둔다).

import { getState } from '../state/store.js';
import {
  getMonthlyRevenueSeries,
  getMonthlyNewCustomerSeries,
  getMonthlyOverdueSeries,
  getMonthlyOutstandingSeries,
  getMonthlyCompletionRateSeries,
  getMonthlyAvgContractAmountSeries,
  getProjectStatusDistribution,
  getPaymentStatusDistribution,
} from '../services/trendService.js';
import { PROJECT_STATUS, PROJECT_STATUS_LABEL, PROJECT_STATUS_ORDER } from '../models/project.js';
import { PAYMENT_STATUS } from '../models/payment.js';
import { formatCurrency } from '../utils/currency.js';
import { escapeHtml } from '../utils/sanitize.js';

const METRICS = [
  {
    key: 'revenue',
    label: '수익 추이',
    chartType: 'line',
    positiveDirection: 'up',
    getSeries: getMonthlyRevenueSeries,
    formatValue: (v) => formatCurrency(v),
    formatChange: (current, previous, positiveDirection) => formatPercentChange(current, previous, positiveDirection),
  },
  {
    key: 'newCustomers',
    label: '신규 고객',
    chartType: 'bar',
    positiveDirection: 'up',
    getSeries: getMonthlyNewCustomerSeries,
    formatValue: (v) => `${v}명`,
    formatChange: (current, previous, positiveDirection) => formatDeltaChange(current, previous, '명', positiveDirection),
  },
  {
    key: 'overdueCount',
    label: '연체 건수',
    chartType: 'bar',
    // 연체 건수는 늘어나는 게 나쁜 신호라, 값이 작아지는 쪽(down)이 "좋은 신호"다.
    positiveDirection: 'down',
    getSeries: getMonthlyOverdueSeries,
    formatValue: (v) => `${v}건`,
    formatChange: (current, previous, positiveDirection) => formatDeltaChange(current, previous, '건', positiveDirection),
  },
  {
    key: 'outstanding',
    label: '미수금 총액 추이',
    chartType: 'line',
    // 미수금도 마찬가지로 줄어드는 쪽이 좋은 신호다.
    positiveDirection: 'down',
    getSeries: getMonthlyOutstandingSeries,
    formatValue: (v) => formatCurrency(v),
    formatChange: (current, previous, positiveDirection) => formatPercentChange(current, previous, positiveDirection),
  },
  {
    key: 'completionRate',
    label: '결제 완료율',
    chartType: 'line',
    yMax: 100,
    positiveDirection: 'up',
    getSeries: getMonthlyCompletionRateSeries,
    formatValue: (v) => `${v}%`,
    formatChange: (current, previous, positiveDirection) => formatDeltaChange(current, previous, '%p', positiveDirection),
  },
  {
    key: 'avgContractAmount',
    label: '평균 계약 단가 추이',
    chartType: 'line',
    positiveDirection: 'up',
    getSeries: getMonthlyAvgContractAmountSeries,
    formatValue: (v) => formatCurrency(v),
    formatChange: (current, previous, positiveDirection) => formatPercentChange(current, previous, positiveDirection),
  },
];

const STATUS_DONUT_COLORS = {
  [PROJECT_STATUS.NEGOTIATION]: '#F0506E',
  [PROJECT_STATUS.IN_PROGRESS]: '#6C5CE7',
  [PROJECT_STATUS.COMPLETED]: '#12B886',
};

const PAYMENT_STATUS_LABELS = {
  [PAYMENT_STATUS.SCHEDULED]: '예정',
  [PAYMENT_STATUS.PAID]: '완료',
  [PAYMENT_STATUS.OVERDUE]: '연체',
  [PAYMENT_STATUS.REFUNDED]: '환불',
};

const PAYMENT_STATUS_DONUT_COLORS = {
  [PAYMENT_STATUS.SCHEDULED]: '#6C5CE7',
  [PAYMENT_STATUS.PAID]: '#12B886',
  [PAYMENT_STATUS.OVERDUE]: '#F0506E',
  [PAYMENT_STATUS.REFUNDED]: 'rgba(36, 31, 66, 0.35)',
};

const PAYMENT_STATUS_DONUT_ORDER = [
  PAYMENT_STATUS.SCHEDULED,
  PAYMENT_STATUS.PAID,
  PAYMENT_STATUS.OVERDUE,
  PAYMENT_STATUS.REFUNDED,
];

// 두 도넛(프로젝트 상태/결제 상태)이 같은 렌더 함수를 공유하도록 각각의 설정을 데이터로 정의한다.
const DONUTS = [
  {
    key: 'projectStatus',
    title: '프로젝트 상태 분포',
    canvasWrapId: 'projectStatusDonutWrap',
    legendId: 'projectStatusDonutLegend',
    order: PROJECT_STATUS_ORDER,
    labelMap: PROJECT_STATUS_LABEL,
    colorMap: STATUS_DONUT_COLORS,
    centerLabel: '전체 프로젝트',
    emptyMessage: '등록된 프로젝트가 없어요.',
    getCounts: (state) => getProjectStatusDistribution(state),
  },
  {
    key: 'paymentStatus',
    title: '결제 상태 분포',
    canvasWrapId: 'paymentStatusDonutWrap',
    legendId: 'paymentStatusDonutLegend',
    order: PAYMENT_STATUS_DONUT_ORDER,
    labelMap: PAYMENT_STATUS_LABELS,
    colorMap: PAYMENT_STATUS_DONUT_COLORS,
    centerLabel: '전체 결제',
    emptyMessage: '등록된 결제가 없어요.',
    getCounts: (state) => getPaymentStatusDistribution(state),
  },
];

// 화살표 방향(실제 증감 그대로: 늘었으면 'up', 줄었으면 'down')과 그 지표의 positiveDirection
// ("커질수록 좋은 지표"면 'up', "작아질수록 좋은 지표"면 'down')을 비교해 색상 톤을 정하는 공용
// 함수. 화살표 자체는 항상 실제 증감을 그대로 나타내고, 색상(초록/빨강)만 이 로직을 따른다 —
// 예: 연체 건수(positiveDirection: 'down')가 늘면(arrowDirection: 'up') "안 좋은 소식"이므로 빨강.
function resolveChangeTone(arrowDirection, positiveDirection) {
  return arrowDirection === positiveDirection ? 'up' : 'down';
}

function formatPercentChange(current, previous, positiveDirection) {
  if (current === null || previous === null || previous === 0) return null;
  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent === 0) return { text: '전월과 동일', tone: null };
  const arrowDirection = percent > 0 ? 'up' : 'down';
  return {
    text: `${percent > 0 ? '▲' : '▼'} 전월 대비 ${Math.abs(percent)}%`,
    tone: resolveChangeTone(arrowDirection, positiveDirection),
  };
}

function formatDeltaChange(current, previous, suffix, positiveDirection) {
  if (current === null || previous === null) return null;
  const delta = current - previous;
  if (delta === 0) return { text: '전월과 동일', tone: null };
  const arrowDirection = delta > 0 ? 'up' : 'down';
  return {
    text: `${delta > 0 ? '▲' : '▼'} 전월 대비 ${Math.abs(delta)}${suffix}`,
    tone: resolveChangeTone(arrowDirection, positiveDirection),
  };
}

// 시계열 값 배열에서(결제 완료율/평균 계약 단가처럼 데이터 없는 달이 null일 수 있으므로) null을
// 건너뛰고 가장 최근 두 값을 "현재/전월"로 뽑는다. null이 없는 지표에는 항상 마지막 두 값 그대로다.
function pickCurrentAndPrevious(values) {
  const nonNull = values.filter((v) => v !== null && v !== undefined);
  return {
    current: nonNull.length > 0 ? nonNull[nonNull.length - 1] : null,
    previous: nonNull.length > 1 ? nonNull[nonNull.length - 2] : null,
  };
}

// 화면을 다시 그릴 때(스토어 변경 등)도 선택했던 지표가 유지되도록 모듈 스코프에 둔다.
let activeMetricKey = METRICS[0].key;
let lineChartInstance = null;
// 도넛이 2개(프로젝트 상태/결제 상태)라 key별로 Chart 인스턴스를 따로 들고 있어야 한다.
const donutChartInstances = {};

export function renderGraphView(container) {
  container.innerHTML = `
    <div class="graph-page-wrap">
      <div class="graph-summary-grid" id="metricSummaryGrid"></div>

      <div class="card graph-page">
        <h2 class="section-title" id="graphDetailLabel"></h2>
        <div class="graph-page__summary">
          <p class="metric-hero__value" id="graphCurrentValue"></p>
          <span class="trend-change" id="graphChange"></span>
        </div>
        <div class="graph-page__canvas-wrap"></div>
      </div>

      <div class="graph-donut-grid">
        ${DONUTS.map(
          (donut) => `
          <div class="card graph-donut-card">
            <h2 class="section-title">${escapeHtml(donut.title)}</h2>
            <div class="graph-donut-card__body">
              <div class="graph-donut-card__canvas-wrap" id="${donut.canvasWrapId}"></div>
              <ul class="graph-donut-card__legend" id="${donut.legendId}"></ul>
            </div>
          </div>`
        ).join('')}
      </div>
    </div>
  `;

  renderSummaryGrid();
  renderActiveMetric();
  DONUTS.forEach(renderDonut);
}

function renderSummaryGrid() {
  const state = getState();
  const grid = document.getElementById('metricSummaryGrid');

  grid.innerHTML = METRICS.map((metric) => {
    const { values } = metric.getSeries(state);
    const { current, previous } = pickCurrentAndPrevious(values);
    const change = current === null ? null : metric.formatChange(current, previous, metric.positiveDirection);
    const valueText = current === null ? '—' : metric.formatValue(current);

    return `
      <button type="button" class="card graph-summary-tile ${metric.key === activeMetricKey ? 'is-active' : ''}" data-metric="${metric.key}">
        <span class="graph-summary-tile__label">${escapeHtml(metric.label)}</span>
        <span class="graph-summary-tile__value">${valueText}</span>
        <span class="trend-change ${change?.tone ? `trend-change--${change.tone}` : ''}">${change ? change.text : ''}</span>
      </button>`;
  }).join('');

  grid.querySelectorAll('[data-metric]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.getAttribute('data-metric') === activeMetricKey) return;
      activeMetricKey = btn.getAttribute('data-metric');
      grid.querySelectorAll('[data-metric]').forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-metric') === activeMetricKey));
      renderActiveMetric();
    });
  });
}

function renderActiveMetric() {
  const state = getState();
  const metric = METRICS.find((m) => m.key === activeMetricKey);
  const { labels, values } = metric.getSeries(state);
  const { current, previous } = pickCurrentAndPrevious(values);

  document.getElementById('graphDetailLabel').textContent = metric.label;
  document.getElementById('graphCurrentValue').textContent = current === null ? '—' : metric.formatValue(current);

  const change = current === null ? null : metric.formatChange(current, previous, metric.positiveDirection);
  const changeEl = document.getElementById('graphChange');
  changeEl.textContent = change ? change.text : '';
  changeEl.className = `trend-change ${change?.tone ? `trend-change--${change.tone}` : ''}`;

  renderLineOrBarChart(metric, labels, values);
}

function renderLineOrBarChart(metric, labels, values) {
  const canvasWrap = document.querySelector('.graph-page__canvas-wrap');

  if (lineChartInstance) {
    lineChartInstance.destroy();
    lineChartInstance = null;
  }

  if (typeof Chart === 'undefined') {
    canvasWrap.innerHTML = `<p class="empty-inline">차트 라이브러리를 불러오지 못했어요. 네트워크 연결을 확인해주세요.</p>`;
    return;
  }

  // renderActiveMetric()가 여러 번 호출되며 canvas가 위 empty-inline으로 교체됐을 수 있으므로
  // (라이브러리 로드 실패 후 재시도 등) 매번 canvas를 새로 만들어 넣는다.
  canvasWrap.innerHTML = '<canvas id="graphCanvas"></canvas>';
  const ctx = document.getElementById('graphCanvas').getContext('2d');

  const dataset =
    metric.chartType === 'line'
      ? (() => {
          const gradient = ctx.createLinearGradient(0, 0, 0, canvasWrap.clientHeight || 260);
          gradient.addColorStop(0, 'rgba(108, 92, 231, 0.35)');
          gradient.addColorStop(1, 'rgba(108, 92, 231, 0)');
          return {
            data: values,
            borderColor: '#6C5CE7',
            backgroundColor: gradient,
            fill: true,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: '#6C5CE7',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
            borderWidth: 2.5,
          };
        })()
      : {
          data: values,
          backgroundColor: '#6C5CE7',
          borderRadius: 6,
          maxBarThickness: 40,
        };

  // y축 max를 데이터/지표 상한에 딱 맞춰 고정하면 그 값을 찍는 포인트(원형 마커)가 캔버스
  // 상단 경계에 걸려 잘린다. 그래서 (a) plot 영역 자체 위에 픽셀 여백을 주고(layout.padding.top),
  // (b) 축 상한 자체도 "고정 max"가 아니라 "제안값(suggestedMax)"으로 살짝 띄운다 — 0~100%
  // 같은 상한이 정해진 지표는 그 상한의 1.1배, 그 외에는 이번 시리즈의 실제 최댓값의 1.1배.
  const numericValues = values.filter((v) => typeof v === 'number');
  const dataMax = numericValues.length > 0 ? Math.max(...numericValues) : 0;
  const referenceMax = metric.yMax ?? dataMax;
  const suggestedMax = referenceMax > 0 ? referenceMax * 1.1 : undefined;

  lineChartInstance = new Chart(ctx, {
    type: metric.chartType,
    data: { labels, datasets: [dataset] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      layout: { padding: { top: 16 } },
      plugins: { legend: { display: false } },
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax,
          ticks: { color: 'rgba(36,31,66,0.6)', precision: 0 },
          grid: { color: 'rgba(36,31,66,0.08)' },
        },
        x: {
          ticks: { color: 'rgba(36,31,66,0.6)' },
          grid: { display: false },
        },
      },
    },
  });
}

// 프로젝트 상태 분포/결제 상태 분포 두 도넛이 공유하는 렌더 함수. DONUTS 배열의 설정 객체
// 하나(donut)를 받아 그 카드의 범례 + Chart.js 도넛(가운데 합계 텍스트 포함)을 그린다.
function renderDonut(donut) {
  const { key, canvasWrapId, legendId, order, labelMap, colorMap, centerLabel, emptyMessage, getCounts } = donut;
  const counts = getCounts(getState());
  const legendEl = document.getElementById(legendId);
  const total = order.reduce((sum, k) => sum + counts[k], 0);

  legendEl.innerHTML = order.map(
    (k) => `
      <li class="graph-donut-card__legend-item">
        <span class="graph-donut-card__legend-dot" style="background: ${colorMap[k]}"></span>
        <span class="graph-donut-card__legend-label">${escapeHtml(labelMap[k])}</span>
        <span class="graph-donut-card__legend-count">${counts[k]}개</span>
      </li>`
  ).join('');

  if (donutChartInstances[key]) {
    donutChartInstances[key].destroy();
    donutChartInstances[key] = null;
  }

  const wrap = document.getElementById(canvasWrapId);

  if (typeof Chart === 'undefined') {
    wrap.innerHTML = '<p class="empty-inline">차트 라이브러리를 불러오지 못했어요.</p>';
    return;
  }

  if (total === 0) {
    wrap.innerHTML = `<p class="empty-inline">${escapeHtml(emptyMessage)}</p>`;
    return;
  }

  wrap.innerHTML = `<canvas id="${canvasWrapId}Canvas"></canvas>`;
  const canvas = document.getElementById(`${canvasWrapId}Canvas`);

  // 도넛 가운데 빈 공간에 총 개수 + 라벨을 그리는 커스텀 플러그인. total/centerLabel은
  // 이 도넛 인스턴스의 값을 클로저로 참조한다(두 도넛이 서로 다른 합계를 갖는다).
  const centerTextPlugin = {
    id: `donutCenterText-${key}`,
    afterDraw(chart) {
      const { ctx, chartArea } = chart;
      const centerX = (chartArea.left + chartArea.right) / 2;
      const centerY = (chartArea.top + chartArea.bottom) / 2;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.fillStyle = '#241F42';
      ctx.font = "700 30px 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(String(total), centerX, centerY - 10);

      ctx.fillStyle = 'rgba(36, 31, 66, 0.6)';
      ctx.font = "600 12px 'Pretendard', -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(centerLabel, centerX, centerY + 14);

      ctx.restore();
    },
  };

  donutChartInstances[key] = new Chart(canvas.getContext('2d'), {
    type: 'doughnut',
    data: {
      labels: order.map((k) => labelMap[k]),
      datasets: [
        {
          data: order.map((k) => counts[k]),
          backgroundColor: order.map((k) => colorMap[k]),
          borderColor: 'rgba(243, 240, 252, 1)',
          borderWidth: 3,
        },
      ],
    },
    plugins: [centerTextPlugin],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: { legend: { display: false } },
    },
  });
}
