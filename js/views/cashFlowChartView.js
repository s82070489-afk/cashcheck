// "최근 6개월 현금흐름 추이" 글래스 카드 — 월별 실제 입금 완료액을 바 차트로 보여준다.
// 별도 차트 라이브러리(recharts 등)는 이 프로젝트의 빌드 도구 없는 순수 ES 모듈 구조와
// 맞지 않아(모두 React 기반이라 번들러가 필요함) 쓰지 않고, 인라인 SVG로 직접 그린다.

import { formatCompactCurrency } from '../utils/currency.js';

const CHART_WIDTH = 600;
const CHART_HEIGHT = 200;
const PADDING_X = 16;
const PADDING_TOP = 28;
const PADDING_BOTTOM = 26;

export function renderCashFlowChartCard(trend) {
  return `
    <section class="card cashflow-card">
      <div class="cashflow-card__header">
        <h2 class="section-title">최근 6개월 현금흐름 추이</h2>
        ${renderChangeIndicator(trend.changePercent)}
      </div>
      ${trend.hasEnoughData ? renderChart(trend) : renderEmptyState()}
    </section>`;
}

function renderChangeIndicator(changePercent) {
  if (changePercent === null) return '';
  if (changePercent === 0) return `<span class="cashflow-card__change">변동 없음</span>`;
  const isUp = changePercent > 0;
  const tone = isUp ? 'up' : 'down';
  const arrow = isUp ? '▲' : '▼';
  return `<span class="cashflow-card__change cashflow-card__change--${tone}">${arrow} 전월 대비 ${Math.abs(changePercent)}%</span>`;
}

function renderEmptyState() {
  return `<p class="empty-inline">데이터가 더 쌓이면 추이를 볼 수 있어요.</p>`;
}

function renderChart({ labels, values }) {
  const plotWidth = CHART_WIDTH - PADDING_X * 2;
  const plotHeight = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;
  const maxValue = Math.max(...values, 1);
  const slotWidth = plotWidth / values.length;
  const barWidth = Math.min(40, slotWidth * 0.5);

  const bars = values
    .map((value, i) => {
      const barHeight = (value / maxValue) * plotHeight;
      const slotCenter = PADDING_X + slotWidth * i + slotWidth / 2;
      const x = slotCenter - barWidth / 2;
      const y = PADDING_TOP + (plotHeight - barHeight);
      const valueY = Math.max(y - 8, PADDING_TOP - 10);

      return `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${Math.max(barHeight, 2).toFixed(1)}" rx="6" fill="url(#cashFlowGradient)" />
        <text x="${slotCenter.toFixed(1)}" y="${valueY.toFixed(1)}" text-anchor="middle" class="cashflow-chart__value">${formatCompactCurrency(value)}</text>
        <text x="${slotCenter.toFixed(1)}" y="${CHART_HEIGHT - 6}" text-anchor="middle" class="cashflow-chart__label">${labels[i]}</text>`;
    })
    .join('');

  return `
    <svg class="cashflow-chart" viewBox="0 0 ${CHART_WIDTH} ${CHART_HEIGHT}" role="img" aria-label="최근 6개월 월별 입금 완료 금액 바 차트">
      <defs>
        <linearGradient id="cashFlowGradient" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#6C5CE7" />
          <stop offset="1" stop-color="#12B886" />
        </linearGradient>
      </defs>
      ${bars}
    </svg>`;
}
