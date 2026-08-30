// 결제 회차(분할 입금) 데이터 모델과 상태 계산(연체 판정 등)을 담당한다.
// 연체 여부는 저장하지 않고 조회 시점마다 계산한다 — 오늘 날짜가 바뀌면 자동으로 반영된다.

import { generateId } from '../utils/id.js';
import { getTodayDateString, diffInDays } from '../utils/date.js';

export const PAYMENT_STATUS = {
  PAID: 'paid',
  OVERDUE: 'overdue',
  SCHEDULED: 'scheduled',
  REFUNDED: 'refunded',
};

export function createPayment({ projectId, name, amount, dueDate }) {
  return {
    id: generateId('payment'),
    projectId,
    name: name.trim(),
    amount: Number(amount),
    dueDate,
    isPaid: false,
    actualPaidDate: null,
    isRefunded: false,
    refundedAt: null,
    createdAt: new Date().toISOString(),
  };
}

/** @returns {string[]} 오류 메시지 목록 (비어있으면 유효함) */
export function validatePayment({ name, amount, dueDate }) {
  const errors = [];
  if (!name || !name.trim()) errors.push('회차명을 입력해주세요. (예: 선금, 중도금, 잔금)');

  const numericAmount = Number(amount);
  if (amount === '' || amount == null || Number.isNaN(numericAmount) || numericAmount <= 0) {
    errors.push('금액은 0보다 커야 합니다.');
  }

  if (!dueDate) errors.push('예정일을 입력해주세요.');

  return errors;
}

export function getPaymentStatus(payment, todayDateString = getTodayDateString()) {
  if (payment.isRefunded) return PAYMENT_STATUS.REFUNDED;
  if (payment.isPaid) return PAYMENT_STATUS.PAID;
  if (payment.dueDate < todayDateString) return PAYMENT_STATUS.OVERDUE;
  return PAYMENT_STATUS.SCHEDULED;
}

export function getOverdueDays(payment, todayDateString = getTodayDateString()) {
  if (getPaymentStatus(payment, todayDateString) !== PAYMENT_STATUS.OVERDUE) return 0;
  return diffInDays(todayDateString, payment.dueDate);
}
