// 결제 회차에 고객/프로젝트 정보를 덧붙이고, 연체/이번 주/다음 주 3개 그룹으로 나눠
// 각 그룹의 건수·합계금액까지 계산하는 입금 캘린더 로직 (연체 판정은 models/payment.js를 사용).

import { getPaymentStatus, getOverdueDays, PAYMENT_STATUS } from '../models/payment.js';
import { getTodayDateString, toDateString, getStartOfWeek, getEndOfWeek } from '../utils/date.js';

function enrichPayment(payment, state, todayDateString) {
  const project = state.projects.find((p) => p.id === payment.projectId);
  const customer = project ? state.customers.find((c) => c.id === project.customerId) : null;
  return {
    ...payment,
    status: getPaymentStatus(payment, todayDateString),
    overdueDays: getOverdueDays(payment, todayDateString),
    projectName: project ? project.name : '',
    customerName: customer ? customer.name : '',
  };
}

/** 모든 결제 회차에 상태/고객명/프로젝트명을 덧붙여 반환한다. */
export function getEnrichedPayments(state, todayDateString = getTodayDateString()) {
  return state.payments.map((payment) => enrichPayment(payment, state, todayDateString));
}

function buildGroup(items) {
  return {
    items: items.sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0)),
    count: items.length,
    total: items.reduce((sum, item) => sum + item.amount, 0),
  };
}

/**
 * 미완료 회차를 연체 / 이번 주 / 다음 주 3개 그룹으로 나눈다.
 * 각 그룹은 { items, count, total } 형태다.
 */
export function groupPaymentsByTimeframe(state, todayDateString = getTodayDateString()) {
  // 입금 완료·환불된 회차는 "앞으로 받을 돈" 타임라인에 보일 필요가 없다.
  const enriched = getEnrichedPayments(state, todayDateString).filter(
    (p) => p.status !== PAYMENT_STATUS.PAID && p.status !== PAYMENT_STATUS.REFUNDED
  );

  const today = new Date();
  const weekStart = getStartOfWeek(today);
  const weekEnd = getEndOfWeek(today);
  const weekStartStr = toDateString(weekStart);
  const weekEndStr = toDateString(weekEnd);

  const nextWeekStart = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 7);
  const nextWeekEnd = new Date(weekEnd.getFullYear(), weekEnd.getMonth(), weekEnd.getDate() + 7);
  const nextWeekStartStr = toDateString(nextWeekStart);
  const nextWeekEndStr = toDateString(nextWeekEnd);

  const overdue = [];
  const thisWeek = [];
  const nextWeek = [];

  enriched.forEach((payment) => {
    if (payment.status === PAYMENT_STATUS.OVERDUE) {
      overdue.push(payment);
    } else if (payment.dueDate >= weekStartStr && payment.dueDate <= weekEndStr) {
      thisWeek.push(payment);
    } else if (payment.dueDate >= nextWeekStartStr && payment.dueDate <= nextWeekEndStr) {
      nextWeek.push(payment);
    }
  });

  return {
    overdue: buildGroup(overdue),
    thisWeek: buildGroup(thisWeek),
    nextWeek: buildGroup(nextWeek),
  };
}
