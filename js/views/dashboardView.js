// CFO 대시보드(홈) 화면 렌더링.
// 표시 항목은 이전과 동일하다(재정 컨디션 점수+하위지표, 핵심 지표 5개, Today Focus, 입금 일정) —
// 경쟁 서비스(CXIO)의 "원형 게이지 + 균일 카드 그리드 + 우측 세로 리스트" 구성과 겹치지 않도록
// 배치·형태만 바꿨다: 가로 바 게이지, 위계가 있는 지표 배치, 상단으로 옮긴 Today Focus,
// 가로 타임라인형 입금 일정. 데이터 계산 로직(dashboardService/scheduleService)은 그대로 둔다.

import { getState } from '../state/store.js';
import { getDashboardMetrics, getTodayFocusItems, getHealthStatus, HEALTH_STATUS_LABEL } from '../services/dashboardService.js';
import { groupPaymentsByTimeframe } from '../services/scheduleService.js';
import { renderTodayFocusCard } from './todayFocusView.js';
import { openReminderMessageModal } from './reminderMessageView.js';
import { PAYMENT_STATUS } from '../models/payment.js';
import { formatCurrency, formatPercent } from '../utils/currency.js';
import { formatDateForDisplay } from '../utils/date.js';
import { escapeHtml } from '../utils/sanitize.js';
import { icons } from '../utils/icons.js';

const HEALTH_TONE = { healthy: 'success', caution: 'warning', risk: 'danger' };

const SCHEDULE_GROUPS = [
  { key: 'overdue', title: '연체' },
  { key: 'thisWeek', title: '이번 주' },
  { key: 'nextWeek', title: '다음 주' },
];

export function renderDashboardView(container) {
  const state = getState();
  const metrics = getDashboardMetrics(state);
  const focusItems = getTodayFocusItems(state);
  const groups = groupPaymentsByTimeframe(state);

  container.innerHTML = `
    ${renderFinanceMoodCard(metrics)}
    ${renderMetricsHero(metrics)}
    ${renderTodayFocusCard(focusItems)}

    <section class="section-block">
      <h2 class="section-title">입금 일정</h2>
      <div class="schedule-timeline">
        ${SCHEDULE_GROUPS.map(({ key, title }) => renderTimelineColumn(title, groups[key])).join('')}
      </div>
    </section>
  `;

  bindReminderButtons(container, groups.overdue.items);
}

// "메시지 만들기" 버튼은 연체(overdue) 그룹 항목에만 렌더링되므로, 그 목록에서만 찾으면 된다.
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

// ── 재정 컨디션 (가로 바 게이지) ──────────────────────────

function renderFinanceMoodCard(metrics) {
  const score = metrics.cashHealthScore;
  const status = getHealthStatus(score);
  const tone = HEALTH_TONE[status];
  const clampedScore = Math.max(0, Math.min(100, score));

  return `
    <section class="card finance-mood-card">
      <div class="finance-mood-card__header">
        <span class="finance-mood-card__label">이번 달 재정 컨디션</span>
        <span class="badge badge--${tone === 'success' ? 'success' : tone === 'warning' ? 'warning' : 'danger'}">${HEALTH_STATUS_LABEL[status]}</span>
      </div>

      <p class="finance-mood-card__score">${clampedScore}<span class="finance-mood-card__score-max">/100</span></p>

      <div class="finance-mood-bar">
        <div class="finance-mood-bar__fill finance-mood-bar__fill--${tone}" style="width: ${clampedScore}%"></div>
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

// ── 핵심 지표: 히어로 1개 + 보조 카드 4개 (균일 그리드를 피한 위계형 배치) ──────

function renderMetricsHero(metrics) {
  return `
    <div class="metrics-hero-layout">
      <div class="card metric-hero">
        <p class="metric-hero__label">이번 달 예상 매출</p>
        <p class="metric-hero__value">${formatCurrency(metrics.expectedRevenueThisMonth)}</p>
        <p class="metric-hero__hint">계약된 회차 기준 · 입금 완료 여부와 무관</p>
      </div>

      <section class="metrics-support-grid">
        ${renderSupportMetric('이번 달 입금 완료', formatCurrency(metrics.actualRevenueThisMonth), 'success')}
        ${renderSupportMetric('미수금 총액', formatCurrency(metrics.totalOutstanding), metrics.totalOutstanding > 0 ? 'danger' : null)}
        ${renderSupportMetric('연체 거래처', `${metrics.overdueCustomerCount}곳`, metrics.overdueCustomerCount > 0 ? 'danger' : null)}
        ${renderSupportMetric('이번 주 입금 예정', formatCurrency(metrics.dueThisWeek), null)}
      </section>
    </div>`;
}

function renderSupportMetric(label, value, tone) {
  const toneClass = tone ? `metric-support__value--${tone}` : '';
  return `
    <div class="card metric-support">
      <p class="metric-support__label">${escapeHtml(label)}</p>
      <p class="metric-support__value ${toneClass}">${escapeHtml(value)}</p>
    </div>`;
}

// ── 입금 일정: 가로 타임라인 (연체 / 이번 주 / 다음 주) ──────────────────────

function renderTimelineColumn(title, group) {
  const count = group?.count ?? 0;

  return `
    <div class="timeline-column">
      <div class="timeline-column__header">
        <span class="timeline-column__title">${escapeHtml(title)}</span>
        <span class="timeline-column__count">${count}건</span>
      </div>
      <p class="timeline-column__total">${formatCurrency(group?.total ?? 0)}</p>
      <div class="timeline-column__items">
        ${count === 0 ? '<p class="empty-inline">예정된 항목이 없어요.</p>' : group.items.map(renderScheduleRow).join('')}
      </div>
    </div>`;
}

function renderScheduleRow(payment) {
  const isOverdue = payment.status === PAYMENT_STATUS.OVERDUE;
  const tag = isOverdue
    ? `<span class="badge badge--danger">연체 ${payment.overdueDays}일</span>`
    : `<span class="badge badge--neutral">${formatDateForDisplay(payment.dueDate)}</span>`;

  return `
    <div class="list-item schedule-row">
      ${isOverdue ? '<span class="schedule-row__dot" aria-hidden="true"></span>' : ''}
      <span class="list-item__body">
        <span class="list-item__title">${escapeHtml(payment.customerName)}</span>
        <span class="list-item__sub">${escapeHtml(payment.projectName)} · ${escapeHtml(payment.name)}</span>
      </span>
      <span class="schedule-row__meta">
        <span class="list-item__amount">${formatCurrency(payment.amount)}</span>
        ${tag}
      </span>
      ${isOverdue ? `
        <span class="schedule-row__actions">
          <button type="button" class="btn-reminder" data-reminder-id="${payment.id}">${icons.message()} 메시지 만들기</button>
        </span>` : ''}
    </div>`;
}
