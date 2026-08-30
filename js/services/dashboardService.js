// 대시보드에 필요한 지표(이번 달 예상 매출/입금 완료, 미수금, 연체 거래처 수,
// 이번 주 입금 예정액, Cash Health Score와 그 하위 지표)와 Today Focus 우선순위 항목을 계산한다.

import { PAYMENT_STATUS } from '../models/payment.js';
import { getEnrichedPayments } from './scheduleService.js';
import {
  getTodayDateString,
  isSameMonth,
  getStartOfWeek,
  getEndOfWeek,
  toDateString,
  parseDateString,
  diffInDays,
} from '../utils/date.js';

export const HEALTH_STATUS = {
  HEALTHY: 'healthy',
  CAUTION: 'caution',
  RISK: 'risk',
};

export const HEALTH_STATUS_LABEL = {
  [HEALTH_STATUS.HEALTHY]: '건강',
  [HEALTH_STATUS.CAUTION]: '주의',
  [HEALTH_STATUS.RISK]: '위험',
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function getHealthStatus(score) {
  if (score >= 70) return HEALTH_STATUS.HEALTHY;
  if (score >= 40) return HEALTH_STATUS.CAUTION;
  return HEALTH_STATUS.RISK;
}

// 미수금 비중(전체 계약금 대비)이 낮을수록, 연체 건수가 적을수록,
// (예정일이 지난 회차 중) 입금률이 높을수록 점수가 높아지는 가중 평균 방식.
function calculateCashHealthScore({ outstandingRatio, overdueCount, paymentRate }) {
  const outstandingScore = clamp(100 - outstandingRatio * 100, 0, 100);
  const overdueScore = clamp(100 - overdueCount * 20, 0, 100);
  const paymentRateScore = clamp(paymentRate * 100, 0, 100);

  const weighted = outstandingScore * 0.4 + overdueScore * 0.35 + paymentRateScore * 0.25;
  return Math.round(clamp(weighted, 0, 100));
}

export function getDashboardMetrics(state, todayDateString = getTodayDateString()) {
  // 환불된 회차는 실제로 들어온/들어올 돈이 아니므로 매출·미수금·입금률 등 모든 집계에서 제외한다.
  const enriched = getEnrichedPayments(state, todayDateString).filter((p) => p.status !== PAYMENT_STATUS.REFUNDED);
  const todayRef = parseDateString(todayDateString);

  // 이번 달 예상 매출: 예정일이 이번 달인 모든 회차 금액 합 (완료 여부 무관)
  const expectedRevenueThisMonth = enriched
    .filter((p) => isSameMonth(p.dueDate, todayRef))
    .reduce((sum, p) => sum + p.amount, 0);

  // 이번 달 입금 완료: 실제 입금일이 이번 달인, 완료 처리된 회차 금액 합
  const actualRevenueThisMonth = enriched
    .filter((p) => p.isPaid && p.actualPaidDate && isSameMonth(p.actualPaidDate, todayRef))
    .reduce((sum, p) => sum + p.amount, 0);

  // 미수금 총액: 입금 완료되지 않은 모든 회차 합
  const unpaidPayments = enriched.filter((p) => !p.isPaid);
  const totalOutstanding = unpaidPayments.reduce((sum, p) => sum + p.amount, 0);

  // 연체 거래처 수: overdue 상태 회차를 가진 고객 수 (중복 제거)
  const overduePayments = enriched.filter((p) => p.status === PAYMENT_STATUS.OVERDUE);
  const overdueCustomerIds = new Set(
    overduePayments
      .map((p) => {
        const project = state.projects.find((proj) => proj.id === p.projectId);
        return project ? project.customerId : null;
      })
      .filter(Boolean)
  );

  // 이번 주 입금 예정액 (미완료 회차 중 이번 주가 예정일인 것)
  const weekStartStr = toDateString(getStartOfWeek(todayRef));
  const weekEndStr = toDateString(getEndOfWeek(todayRef));
  const dueThisWeek = enriched
    .filter((p) => !p.isPaid && p.dueDate >= weekStartStr && p.dueDate <= weekEndStr)
    .reduce((sum, p) => sum + p.amount, 0);

  const totalContractAmount = state.projects.reduce((sum, project) => sum + project.contractAmount, 0);
  const outstandingRatio = totalContractAmount > 0 ? totalOutstanding / totalContractAmount : 0;

  // 예정일이 오늘 이전(도래)인 회차 중 실제로 입금 완료된 비율 = 입금률
  const maturedPayments = enriched.filter((p) => p.dueDate <= todayDateString);
  const maturedCount = maturedPayments.length;
  const maturedPaidCount = maturedPayments.filter((p) => p.isPaid).length;
  const paymentRate = maturedCount > 0 ? maturedPaidCount / maturedCount : 1;

  const cashHealthScore = calculateCashHealthScore({
    outstandingRatio,
    overdueCount: overduePayments.length,
    paymentRate,
  });

  return {
    expectedRevenueThisMonth,
    actualRevenueThisMonth,
    totalOutstanding,
    overdueCustomerCount: overdueCustomerIds.size,
    overdueCount: overduePayments.length,
    dueThisWeek,
    cashHealthScore,
    outstandingRatio,
    paymentRate,
  };
}

// 오늘 기준 "연체 N일 경과" + "계약 종료 임박(7일 이내)" 항목을 심각도 순으로 최대 5개 반환한다.
export function getTodayFocusItems(state, todayDateString = getTodayDateString()) {
  const enriched = getEnrichedPayments(state, todayDateString).filter((p) => p.status !== PAYMENT_STATUS.REFUNDED);

  const overdueItems = enriched
    .filter((p) => p.status === PAYMENT_STATUS.OVERDUE)
    .map((p) => ({
      type: 'overdue',
      severity: p.overdueDays,
      paymentId: p.id,
      name: p.name,
      customerName: p.customerName,
      projectName: p.projectName,
      amount: p.amount,
      overdueDays: p.overdueDays,
    }));

  const endingSoonItems = state.projects
    .map((project) => ({ project, daysLeft: diffInDays(project.endDate, todayDateString) }))
    .filter(({ daysLeft }) => daysLeft >= 0 && daysLeft <= 7)
    .map(({ project, daysLeft }) => {
      const customer = state.customers.find((c) => c.id === project.customerId);
      return {
        type: 'endingSoon',
        severity: 7 - daysLeft,
        projectId: project.id,
        customerName: customer ? customer.name : '',
        projectName: project.name,
        daysLeft,
      };
    });

  return [...overdueItems, ...endingSoonItems]
    .sort((a, b) => b.severity - a.severity)
    .slice(0, 5);
}

// 최근 N개월(기본 6개월)간 월별 "실제 입금 완료" 총액을 오래된 달 → 최신 달 순으로 반환한다.
// 환불된 회차는 실제로 들어온 돈이 아니므로 제외한다 (getDashboardMetrics와 동일한 원칙).
// 값이 있는 달(0원 초과)이 3개월 미만이면 hasEnoughData: false — 대시보드에서 빈 상태 문구로 대체한다.
export function getCashFlowTrend(state, monthsCount = 6, referenceDate = new Date()) {
  const enriched = getEnrichedPayments(state).filter(
    (p) => p.status !== PAYMENT_STATUS.REFUNDED && p.isPaid && p.actualPaidDate
  );

  const months = [];
  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - i, 1);
    months.push({ year: d.getFullYear(), month: d.getMonth(), label: `${d.getMonth() + 1}월` });
  }

  const values = months.map(({ year, month }) =>
    enriched
      .filter((p) => {
        const paidDate = parseDateString(p.actualPaidDate);
        return paidDate.getFullYear() === year && paidDate.getMonth() === month;
      })
      .reduce((sum, p) => sum + p.amount, 0)
  );

  const monthsWithData = values.filter((v) => v > 0).length;
  const last = values[values.length - 1];
  const previous = values[values.length - 2];
  const changePercent = previous > 0 ? Math.round(((last - previous) / previous) * 100) : null;

  return {
    labels: months.map((m) => m.label),
    values,
    changePercent,
    hasEnoughData: monthsWithData >= 3,
  };
}
