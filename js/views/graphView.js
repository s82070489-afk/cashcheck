// "그래프" 탭 — 독립 페이지. 상단 지표 전환 탭(수익 추이/신규 고객/연체 건수) + 현재 값 +
// 전월 대비 증감 + 차트(Chart.js)를 보여준다.
// 지표는 METRICS 배열로 관리한다 — 나중에 지표를 늘리려면 이 배열에 항목 하나만 추가하면 된다
// (트렌드 시계열은 trendService.js에, 값 포맷은 각 지표 정의 안에 함께 둔다).

import { getState } from '../state/store.js';
import {
  getMonthlyRevenueSeries,
  getMonthlyNewCustomerSeries,
  getMonthlyOverdueSeries,
} from '../services/trendService.js';
import { formatCurrency } from '../utils/currency.js';
import { escapeHtml } from '../utils/sanitize.js';

const METRICS = [
  {
    key: 'revenue',
    label: '수익 추이',
    chartType: 'line',
    getSeries: getMonthlyRevenueSeries,
    formatValue: (v) => formatCurrency(v),
    formatChange: (current, previous) => formatPercentChange(current, previous),
  },
  {
    key: 'newCustomers',
    label: '신규 고객',
    chartType: 'bar',
    getSeries: getMonthlyNewCustomerSeries,
    formatValue: (v) => `${v}명`,
    formatChange: (current, previous) => formatDeltaChange(current, previous, '명'),
  },
  {
    key: 'overdueCount',
    label: '연체 건수',
    chartType: 'bar',
    getSeries: getMonthlyOverdueSeries,
    formatValue: (v) => `${v}건`,
    formatChange: (current, previous) => formatDeltaChange(current, previous, '건'),
  },
];

// 요청 사양: 증가는 초록(up), 감소는 빨강(down) — 지표의 의미(연체 건수는 늘면 안 좋다는 것)와
// 무관하게 증감 방향으로만 색을 정한다.
function formatPercentChange(current, previous) {
  if (previous === 0) return null;
  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent === 0) return { text: '전월과 동일', tone: null };
  return {
    text: `${percent > 0 ? '▲' : '▼'} 전월 대비 ${Math.abs(percent)}%`,
    tone: percent > 0 ? 'up' : 'down',
  };
}

function formatDeltaChange(current, previous, suffix) {
  const delta = current - previous;
  if (delta === 0) return { text: '전월과 동일', tone: null };
  return {
    text: `${delta > 0 ? '▲' : '▼'} 전월 대비 ${Math.abs(delta)}${suffix}`,
    tone: delta > 0 ? 'up' : 'down',
  };
}

// 화면을 다시 그릴 때(스토어 변경 등)도 선택했던 탭이 유지되도록 모듈 스코프에 둔다.
let activeMetricKey = METRICS[0].key;
let chartInstance = null;

export function renderGraphView(container) {
  container.innerHTML = `
    <div class="card graph-page">
      <div class="tabs" id="metricTabs">
        ${METRICS.map(
          (m) => `<button type="button" class="tabs__item ${m.key === activeMetricKey ? 'is-active' : ''}" data-metric="${m.key}">${escapeHtml(m.label)}</button>`
        ).join('')}
      </div>

      <div class="graph-page__summary">
        <p class="metric-hero__value" id="graphCurrentValue"></p>
        <span class="trend-change" id="graphChange"></span>
      </div>

      <div class="graph-page__canvas-wrap"></div>
    </div>
  `;

  document.getElementById('metricTabs').querySelectorAll('[data-metric]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.getAttribute('data-metric') === activeMetricKey) return;
      activeMetricKey = btn.getAttribute('data-metric');
      document
        .getElementById('metricTabs')
        .querySelectorAll('[data-metric]')
        .forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-metric') === activeMetricKey));
      renderActiveMetric();
    });
  });

  renderActiveMetric();
}

function renderActiveMetric() {
  const state = getState();
  const metric = METRICS.find((m) => m.key === activeMetricKey);
  const { labels, values } = metric.getSeries(state);
  const current = values[values.length - 1] ?? 0;
  const previous = values[values.length - 2] ?? 0;

  document.getElementById('graphCurrentValue').textContent = metric.formatValue(current);

  const change = metric.formatChange(current, previous);
  const changeEl = document.getElementById('graphChange');
  changeEl.textContent = change ? change.text : '';
  changeEl.className = `trend-change ${change?.tone ? `trend-change--${change.tone}` : ''}`;

  renderChart(metric, labels, values);
}

function renderChart(metric, labels, values) {
  const canvasWrap = document.querySelector('.graph-page__canvas-wrap');

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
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

  chartInstance = new Chart(ctx, {
    type: metric.chartType,
    data: { labels, datasets: [dataset] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: {
          beginAtZero: true,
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
