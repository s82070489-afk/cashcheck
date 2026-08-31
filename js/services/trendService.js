// 그래프 페이지에서 쓰는 지표별 "최근 N개월 월별 값" 시계열 계산.
// 수익 추이는 홈 대시보드 카드와 같은 숫자를 보여줘야 하므로 getCashFlowTrend를 그대로 재사용한다
// (계산 로직을 두 곳에 따로 두면 숫자가 어긋날 위험이 있다).

import { getCashFlowTrend } from './dashboardService.js';
import { getPaymentStatus, PAYMENT_STATUS } from '../models/payment.js';
import { parseDateString, getTodayDateString } from '../utils/date.js';

function buildMonthBuckets(monthsCount, referenceDate) {
  const months = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - i, 1);
    months.push({ year: d.getFullYear(), month: d.getMonth(), label: `${d.getMonth() + 1}월` });
  }
  return months;
}

export function getMonthlyRevenueSeries(state, monthsCount = 6, referenceDate = new Date()) {
  const trend = getCashFlowTrend(state, monthsCount, referenceDate);
  return { labels: trend.labels, values: trend.values };
}

// 신규 고객: 고객 등록일(createdAt) 기준 월별 신규 등록 수.
export function getMonthlyNewCustomerSeries(state, monthsCount = 6, referenceDate = new Date()) {
  const months = buildMonthBuckets(monthsCount, referenceDate);
  const values = months.map(
    ({ year, month }) =>
      state.customers.filter((c) => {
        const created = new Date(c.createdAt);
        return created.getFullYear() === year && created.getMonth() === month;
      }).length
  );
  return { labels: months.map((m) => m.label), values };
}

// 연체 건수: 연체 여부는 저장하지 않고 조회 시점마다 계산하는 이 앱의 원칙상 "그 달에 실제로
// 연체 상태였는지"를 보여주는 과거 스냅샷은 남아있지 않다. 대신 "예정일(dueDate)이 그 달인 회차 중,
// 오늘 기준으로 지금도 연체 중인 건수"로 근사한다 — 예정일이 지난 미완료 회차는 시간이 지나도
// 계속 그 예정일의 달에 속한 연체 건으로 집계된다.
export function getMonthlyOverdueSeries(state, monthsCount = 6, referenceDate = new Date()) {
  const today = getTodayDateString();
  const months = buildMonthBuckets(monthsCount, referenceDate);
  const values = months.map(
    ({ year, month }) =>
      state.payments.filter((p) => {
        const due = parseDateString(p.dueDate);
        if (due.getFullYear() !== year || due.getMonth() !== month) return false;
        return getPaymentStatus(p, today) === PAYMENT_STATUS.OVERDUE;
      }).length
  );
  return { labels: months.map((m) => m.label), values };
}
