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

// 미수금 총액 추이: isPaid가 false인 회차의 amount 합을, 그 회차의 예정월(dueDate) 기준으로
// 버킷팅한다 — "그 달에 결제 예정이었는데 아직 안 걷힌 금액의 누적" 스냅샷.
export function getMonthlyOutstandingSeries(state, monthsCount = 6, referenceDate = new Date()) {
  const months = buildMonthBuckets(monthsCount, referenceDate);
  const values = months.map(({ year, month }) =>
    state.payments
      .filter((p) => {
        if (p.isPaid) return false;
        if (!p.dueDate) return false;
        const due = parseDateString(p.dueDate);
        return due.getFullYear() === year && due.getMonth() === month;
      })
      .reduce((sum, p) => sum + p.amount, 0)
  );
  return { labels: months.map((m) => m.label), values };
}

// 결제 완료율: 그 달이 dueDate인 전체 회차 대비 isPaid인 비율(%). 그 달에 예정된 회차가
// 하나도 없으면(분모 0) 0%로 두지 않고 null을 반환한다 — "완료율 0%"와 "데이터 없음"은
// 다른 의미이고, 그래프 페이지 쪽에서 null은 점을 찍지 않고 건너뛴다.
export function getMonthlyCompletionRateSeries(state, monthsCount = 6, referenceDate = new Date()) {
  const months = buildMonthBuckets(monthsCount, referenceDate);
  const values = months.map(({ year, month }) => {
    const duePayments = state.payments.filter((p) => {
      if (!p.dueDate) return false;
      const due = parseDateString(p.dueDate);
      return due.getFullYear() === year && due.getMonth() === month;
    });
    if (duePayments.length === 0) return null;
    const paidCount = duePayments.filter((p) => p.isPaid).length;
    return Math.round((paidCount / duePayments.length) * 100);
  });
  return { labels: months.map((m) => m.label), values };
}

// 평균 계약 단가 추이: startDate가 그 달인 프로젝트들의 contractAmount 평균. contractAmount가
// 없는(null/undefined) 프로젝트는 평균에서 제외한다. 그 달에 시작한(금액이 있는) 프로젝트가
// 하나도 없으면 완료율과 같은 원칙으로 null을 반환해 거짓 ₩0 지점이 찍히지 않게 한다.
export function getMonthlyAvgContractAmountSeries(state, monthsCount = 6, referenceDate = new Date()) {
  const months = buildMonthBuckets(monthsCount, referenceDate);
  const values = months.map(({ year, month }) => {
    const startedWithAmount = state.projects.filter((p) => {
      if (!p.startDate) return false;
      if (p.contractAmount == null || !Number.isFinite(Number(p.contractAmount))) return false;
      const start = parseDateString(p.startDate);
      return start.getFullYear() === year && start.getMonth() === month;
    });
    if (startedWithAmount.length === 0) return null;
    const total = startedWithAmount.reduce((sum, p) => sum + Number(p.contractAmount), 0);
    return Math.round(total / startedWithAmount.length);
  });
  return { labels: months.map((m) => m.label), values };
}

// 프로젝트 상태 분포: 시계열이 아니라 "지금" 기준 스냅샷 1개 — status별 프로젝트 개수.
export function getProjectStatusDistribution(state) {
  const counts = { negotiation: 0, inProgress: 0, completed: 0 };
  state.projects.forEach((p) => {
    if (counts[p.status] !== undefined) counts[p.status] += 1;
  });
  return counts;
}

// 결제 상태 분포: 시계열이 아니라 "지금" 기준 스냅샷 1개 — models/payment.js의 getPaymentStatus()를
// 그대로 재사용해 회차별 상태(scheduled/paid/overdue/refunded)를 판정하고 개수만 센다.
// 별도의 연체·완료 판정 로직을 새로 만들지 않는다 — dueDate 비교 등은 전부 getPaymentStatus에 위임.
export function getPaymentStatusDistribution(state, todayDateString = getTodayDateString()) {
  const counts = { scheduled: 0, paid: 0, overdue: 0, refunded: 0 };
  state.payments.forEach((p) => {
    const status = getPaymentStatus(p, todayDateString);
    if (counts[status] !== undefined) counts[status] += 1;
  });
  return counts;
}
