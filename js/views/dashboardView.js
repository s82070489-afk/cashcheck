// CFO 대시보드(홈) 화면 렌더링 — Cash Health Score 카드(하위 지표 포함), 핵심 지표 카드,
// Today Focus(다크 카드), 입금 일정(연체/이번 주/다음 주 그룹 + 합계금액)을 한 화면에 배치한다.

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
    <div class="dashboard-top">
      ${renderHealthCard(metrics)}
      <section class="metrics-grid">
        ${renderMetricCard('이번 달 예상 매출', formatCurrency(metrics.expectedRevenueThisMonth), 'primary')}
        ${renderMetricCard('이번 달 입금 완료', formatCurrency(metrics.actualRevenueThisMonth), 'success')}
        ${renderMetricCard('미수금 총액', formatCurrency(metrics.totalOutstanding), metrics.totalOutstanding > 0 ? 'danger' : null)}
        ${renderMetricCard('연체 거래처', `${metrics.overdueCustomerCount}곳`, metrics.overdueCustomerCount > 0 ? 'danger' : null)}
        ${renderMetricCard('이번 주 입금 예정', formatCurrency(metrics.dueThisWeek))}
      </section>
    </div>

    <div class="dashboard-bottom">
      ${renderTodayFocusCard(focusItems)}
      <section class="section-block">
        <h2 class="section-title">입금 일정</h2>
        ${renderSchedule(groups)}
      </section>
    </div>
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

function renderHealthCard(metrics) {
  const score = metrics.cashHealthScore;
  const status = getHealthStatus(score);
  const tone = HEALTH_TONE[status];

  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);

  return `
    <section class="card health-card">
      <div class="health-gauge">
        <svg viewBox="0 0 108 108" class="health-gauge__svg" aria-hidden="true">
          <circle cx="54" cy="54" r="${radius}" class="health-gauge__track" />
          <circle
            cx="54" cy="54" r="${radius}"
            class="health-gauge__progress health-gauge__progress--${tone}"
            stroke-dasharray="${circumference}"
            stroke-dashoffset="${offset}"
          />
        </svg>
        <div class="health-gauge__center">
          <span class="health-gauge__score">${score}</span>
          <span class="health-gauge__max">/100</span>
        </div>
      </div>
      <div class="health-card__side">
        <p class="health-card__label">Cash Health Score</p>
        <p class="health-card__status health-card__status--${tone}">${HEALTH_STATUS_LABEL[status]}</p>
        <div class="health-submetrics">
          <div class="health-submetric">
            <span class="health-submetric__label">미수금 비율</span>
            <span class="health-submetric__value">${formatPercent(metrics.outstandingRatio)}</span>
          </div>
          <div class="health-submetric">
            <span class="health-submetric__label">연체 건수</span>
            <span class="health-submetric__value">${metrics.overdueCount}건</span>
          </div>
          <div class="health-submetric">
            <span class="health-submetric__label">입금률</span>
            <span class="health-submetric__value">${formatPercent(metrics.paymentRate)}</span>
          </div>
        </div>
      </div>
    </section>`;
}

function renderMetricCard(label, value, tone) {
  const toneClass = tone ? `metric-value--${tone}` : '';
  return `
    <div class="card metric-card">
      <p class="metric-label">${escapeHtml(label)}</p>
      <p class="metric-value ${toneClass}">${escapeHtml(value)}</p>
    </div>`;
}

function renderSchedule(groups) {
  const sections = SCHEDULE_GROUPS.map(({ key, title }) => renderScheduleGroup(title, groups[key])).filter(Boolean);

  if (sections.length === 0) {
    return `<p class="empty-inline">예정된 입금 일정이 없어요.</p>`;
  }
  return sections.join('');
}

function renderScheduleGroup(title, group) {
  if (!group || group.count === 0) return '';
  return `
    <div class="schedule-group">
      <div class="schedule-group__header">
        <span class="schedule-group__title">${escapeHtml(title)} <span class="schedule-group__count">${group.count}건</span></span>
        <span class="schedule-group__total">${formatCurrency(group.total)}</span>
      </div>
      <div class="card list-card">
        ${group.items.map(renderScheduleRow).join('')}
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
