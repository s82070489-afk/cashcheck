// CFO 대시보드(홈) 화면 렌더링.
// 헤더 바로 아래 2단 그리드(좌 현금 컨디션 히어로 / 우 신경 쓸 항목) → 최근 6개월 현금흐름
// 추이 차트 → 보조 지표 4개 → 가로 스크롤 입금 일정 카드 순으로 배치한다.
// 데이터 계산 로직(dashboardService/scheduleService)은 그대로 둔다.

import { getState } from '../state/store.js';
import {
  getDashboardMetrics,
  getTodayFocusItems,
  getHealthStatus,
  HEALTH_STATUS_LABEL,
  getCashFlowTrend,
} from '../services/dashboardService.js';
import { groupPaymentsByTimeframe } from '../services/scheduleService.js';
import { renderTodayFocusCard } from './todayFocusView.js';
import { renderCashFlowChartCard } from './cashFlowChartView.js';
import { openReminderMessageModal } from './reminderMessageView.js';
import { PAYMENT_STATUS } from '../models/payment.js';
import { formatCurrency, formatPercent } from '../utils/currency.js';
import { formatDateForDisplay } from '../utils/date.js';
import { escapeHtml } from '../utils/sanitize.js';
import { icons } from '../utils/icons.js';

const HEALTH_TONE = { healthy: 'success', caution: 'warning', risk: 'danger' };

export function renderDashboardView(container) {
  const state = getState();
  const metrics = getDashboardMetrics(state);
  const focusItems = getTodayFocusItems(state);
  const groups = groupPaymentsByTimeframe(state);
  const schedulePayments = [...groups.overdue.items, ...groups.thisWeek.items, ...groups.nextWeek.items];
  const cashFlowTrend = getCashFlowTrend(state);

  container.innerHTML = `
    <div class="dashboard-hero-grid">
      ${renderCashHeroCard(metrics)}
      ${renderTodayFocusCard(focusItems)}
    </div>

    ${renderCashFlowChartCard(cashFlowTrend)}

    <section class="metrics-support-grid">
      ${renderSupportMetric('이번 달 입금 완료', formatCurrency(metrics.actualRevenueThisMonth), 'success')}
      ${renderSupportMetric('미수금 총액', formatCurrency(metrics.totalOutstanding), metrics.totalOutstanding > 0 ? 'danger' : null)}
      ${renderSupportMetric('연체 거래처', `${metrics.overdueCustomerCount}곳`, metrics.overdueCustomerCount > 0 ? 'danger' : null)}
      ${renderSupportMetric('이번 주 입금 예정', formatCurrency(metrics.dueThisWeek), null)}
    </section>

    <section class="section-block">
      <h2 class="section-title">${icons.calendar()}입금 일정</h2>
      ${schedulePayments.length === 0
        ? '<p class="empty-inline">예정된 항목이 없어요.</p>'
        : `<div class="schedule-scroll">${schedulePayments.map(renderScheduleCard).join('')}</div>`}
    </section>
  `;

  bindReminderButtons(container, groups.overdue.items);
}

// "메시지 만들기" 버튼은 연체(overdue) 항목에만 렌더링되므로, 그 목록에서만 찾으면 된다.
function bindReminderButtons(container, overduePayments) {
  container.querySelectorAll('[data-reminder-id]').forEach((btn) => {
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      const payment = overduePayments.find((p) => p.id === btn.getAttribute('data-reminder-id'));
      if (!payment) return;
      openReminderMessageModal({ payment, projectName: payment.projectName, customerName: payment.customerName });
    });
  });
}

// ── 이번 달 현금 컨디션 히어로 카드 (2단 그리드 좌측) ──────────────────────
// 금액(예상 매출)을 그라데이션 텍스트로 크게 보여주고, 그 아래 바이올렛→그린 그라데이션
// 게이지로 재정 컨디션 점수를, 게이지 아래 하위 지표 3개를 가로로 배치한다.

function renderCashHeroCard(metrics) {
  const score = metrics.cashHealthScore;
  const status = getHealthStatus(score);
  const tone = HEALTH_TONE[status];
  const clampedScore = Math.max(0, Math.min(100, score));

  return `
    <section class="card cash-hero-card">
      <div class="cash-hero-card__header">
        <span class="cash-hero-card__header-left">
          <span class="icon-badge">${icons.trendingUp()}</span>
          <span class="metric-hero__label">이번 달 현금 컨디션</span>
        </span>
        <span class="badge badge--${tone}">${HEALTH_STATUS_LABEL[status]}</span>
      </div>

      <p class="metric-hero__value">${formatCurrency(metrics.expectedRevenueThisMonth)}</p>
      <p class="metric-hero__hint">계약된 회차 기준 · 입금 완료 여부와 무관</p>

      <div class="cash-hero-card__gauge">
        <div class="cash-hero-card__gauge-fill" style="width: ${clampedScore}%"></div>
      </div>

      <div class="finance-mood-submetrics">
        <div class="finance-mood-submetric">
          <span class="finance-mood-submetric__value">${formatPercent(metrics.outstandingRatio)}</span>
          <span class="finance-mood-submetric__label">미수금 비율</span>
        </div>
        <div class="finance-mood-submetric">
          <span class="finance-mood-submetric__value">${metrics.overdueCount}건</span>
          <span class="finance-mood-submetric__label">연체 건수</span>
        </div>
        <div class="finance-mood-submetric">
          <span class="finance-mood-submetric__value">${formatPercent(metrics.paymentRate)}</span>
          <span class="finance-mood-submetric__label">입금률</span>
        </div>
      </div>
    </section>`;
}

// ── 보조 지표 4개 ──────────────────────────────────────────

function renderSupportMetric(label, value, tone) {
  const toneClass = tone ? `metric-support__value--${tone}` : '';
  return `
    <div class="card metric-support">
      <p class="metric-support__label">${escapeHtml(label)}</p>
      <p class="metric-support__value ${toneClass}">${escapeHtml(value)}</p>
    </div>`;
}

// ── 입금 일정: 가로 스크롤 카드 ──────────────────────────────

function renderScheduleCard(payment) {
  const isOverdue = payment.status === PAYMENT_STATUS.OVERDUE;
  const tag = isOverdue
    ? `<span class="badge badge--danger">연체 ${payment.overdueDays}일</span>`
    : `<span class="badge badge--neutral">예정</span>`;
  const amountTone = isOverdue ? 'schedule-card__amount--danger' : 'schedule-card__amount--success';

  return `
    <div class="card schedule-card">
      ${tag}
      <p class="schedule-card__name">${escapeHtml(payment.customerName)} · ${escapeHtml(payment.projectName)}</p>
      <p class="schedule-card__date">예정일 ${formatDateForDisplay(payment.dueDate)}</p>
      <p class="schedule-card__amount ${amountTone}">${formatCurrency(payment.amount)}</p>
      ${isOverdue ? `<button type="button" class="btn-reminder" data-reminder-id="${payment.id}">${icons.message()} 메시지 만들기</button>` : ''}
    </div>`;
}
