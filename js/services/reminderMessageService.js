// 연체 결제 건에 대한 입금 독촉 메시지를 문자열 템플릿 조합으로 생성한다.
// 생성형 AI API를 호출하지 않는다 — 연체일수 구간에 따라 정해진 3가지 톤 문구에 값만 채워 넣는다.

import { formatWon } from '../utils/currency.js';
import { formatDateForDisplay } from '../utils/date.js';

export const TONE = {
  GENTLE: 'gentle',
  STANDARD: 'standard',
  FINAL: 'final',
};

export const TONE_ORDER = [TONE.GENTLE, TONE.STANDARD, TONE.FINAL];

export const TONE_LABEL = {
  [TONE.GENTLE]: '정중한 리마인드',
  [TONE.STANDARD]: '기본 독촉',
  [TONE.FINAL]: '최종 요청',
};

// 연체일수 구간별 기본 톤: 1~7일 정중한 리마인드, 8~20일 기본 독촉, 21일 이상 최종 요청.
export function getDefaultTone(overdueDays) {
  if (overdueDays <= 7) return TONE.GENTLE;
  if (overdueDays <= 20) return TONE.STANDARD;
  return TONE.FINAL;
}

const TEMPLATES = {
  [TONE.GENTLE]: ({ customerName, projectName, paymentName, amountText, dueDateText }) =>
    `안녕하세요, ${customerName}님. ${projectName} 관련하여 ${paymentName} ${amountText}이 ${dueDateText}에 예정되어 있었는데 혹시 확인 부탁드려도 될까요? 바쁘신 와중에 놓치신 거라면 편하신 시일 내에 처리해 주시면 감사하겠습니다.`,

  [TONE.STANDARD]: ({ customerName, projectName, paymentName, amountText, dueDateText, overdueDays }) =>
    `안녕하세요, ${customerName}님. ${projectName}의 ${paymentName} ${amountText}이 ${dueDateText} 예정이었는데, 현재 ${overdueDays}일 지난 상태입니다. 확인 부탁드리며, 처리 가능하신 일정 회신 주시면 감사하겠습니다.`,

  [TONE.FINAL]: ({ customerName, projectName, paymentName, amountText, dueDateText, overdueDays }) =>
    `안녕하세요, ${customerName}님. ${projectName}의 ${paymentName} ${amountText}이 ${dueDateText} 예정이었으나 현재 ${overdueDays}일째 지연되고 있습니다. 빠른 시일 내 처리 부탁드리며, 어려운 사정이 있으시면 말씀 주시기 바랍니다.`,
};

/**
 * @param {{ tone: string, customerName: string, projectName: string, paymentName: string,
 *   amount: number, dueDate: string, overdueDays: number }} params
 * @returns {string} 완성된 독촉 메시지 (순수 텍스트, 이모지·서식 없음)
 */
export function buildReminderMessage({ tone, customerName, projectName, paymentName, amount, dueDate, overdueDays }) {
  const build = TEMPLATES[tone] ?? TEMPLATES[TONE.GENTLE];
  return build({
    customerName,
    projectName,
    paymentName,
    amountText: formatWon(amount),
    dueDateText: formatDateForDisplay(dueDate),
    overdueDays,
  });
}
