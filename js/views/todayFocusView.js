// 신경 쓸 항목 카드 렌더링. (연체/종료임박 우선순위 항목 — 최대 5개, 계산은 dashboardService가 담당)
// 다른 카드와 동일한 글래스 카드이며, 2단 그리드 우측 컬럼에 들어가므로 칩 형태로 세로 나열한다:
// 경고(연체)=로즈레드 아이콘, 일정임박=바이올렛 아이콘.

import { escapeHtml } from '../utils/sanitize.js';
import { formatCurrency } from '../utils/currency.js';
import { icons } from '../utils/icons.js';

export function renderTodayFocusCard(items) {
  return `
    <section class="card">
      <h2 class="section-title">${icons.alert()}신경 쓸 항목</h2>
      ${items.length === 0 ? renderEmpty() : renderList(items)}
    </section>`;
}

function renderEmpty() {
  return `<p class="empty-inline">지금은 특별히 신경 쓸 항목이 없어요.</p>`;
}

function renderList(items) {
  return `<div class="focus-list">${items.map(renderFocusItem).join('')}</div>`;
}

function renderFocusItem(item) {
  const isOverdue = item.type === 'overdue';
  const iconTone = isOverdue ? 'focus-row__icon--danger' : 'focus-row__icon--warning';
  const iconMarkup = isOverdue ? icons.alert() : icons.calendar();

  const sub = isOverdue
    ? `${escapeHtml(item.name)} ${formatCurrency(item.amount)} · 연체 ${item.overdueDays}일 경과`
    : item.daysLeft === 0
      ? '계약 종료 임박 · 오늘 종료'
      : `계약 종료 임박 · 종료까지 D-${item.daysLeft}`;

  return `
    <div class="focus-row">
      <span class="focus-row__icon ${iconTone}">${iconMarkup}</span>
      <div class="focus-row__body">
        <p class="focus-row__title">${escapeHtml(item.customerName)} · ${escapeHtml(item.projectName)}</p>
        <p class="focus-row__sub">${sub}</p>
      </div>
    </div>`;
}
