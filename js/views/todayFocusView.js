// Today Focus 다크 카드 렌더링. (연체/종료임박 우선순위 항목 — 최대 5개, 계산은 dashboardService가 담당)
// 다른 카드들과 달리 다크 배경으로 시각적 대비를 준다: 경고(연체)=빨강 아이콘, 일정임박=주황 아이콘.

import { escapeHtml } from '../utils/sanitize.js';
import { formatCurrency } from '../utils/currency.js';
import { icons } from '../utils/icons.js';

export function renderTodayFocusCard(items) {
  return `
    <section class="card card--dark">
      <h2 class="section-title section-title--dark">Today Focus</h2>
      ${items.length === 0 ? renderEmpty() : renderList(items)}
    </section>`;
}

function renderEmpty() {
  return `<p class="empty-inline empty-inline--dark">지금은 특별히 신경 쓸 항목이 없어요.</p>`;
}

function renderList(items) {
  return `<div class="focus-list">${items.map(renderFocusItem).join('')}</div>`;
}

function renderFocusItem(item) {
  const isOverdue = item.type === 'overdue';
  const iconTone = isOverdue ? 'focus-row__icon--danger' : 'focus-row__icon--warning';
  const iconMarkup = isOverdue ? icons.alert() : icons.calendar();

  const subLine1 = isOverdue
    ? `${escapeHtml(item.name)} ${formatCurrency(item.amount)}`
    : '계약 종료 임박';
  const subLine2 = isOverdue
    ? `연체 ${item.overdueDays}일 경과`
    : item.daysLeft === 0
      ? '오늘 종료'
      : `종료까지 D-${item.daysLeft}`;

  return `
    <div class="focus-row">
      <span class="focus-row__icon ${iconTone}">${iconMarkup}</span>
      <div class="focus-row__body">
        <p class="focus-row__title">${escapeHtml(item.customerName)} · ${escapeHtml(item.projectName)}</p>
        <p class="focus-row__sub">${subLine1}</p>
        <p class="focus-row__sub">${subLine2}</p>
      </div>
    </div>`;
}
