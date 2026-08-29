// 프로젝트 데이터 모델 생성과 입력값 유효성 검사를 담당한다.
// 고객(customer) 1명은 여러 프로젝트를 가질 수 있다 (1:N, customerId로 연결).
// 상태는 협의/진행중/완료 3단계로만 단순화한다 (그 이상의 세분화된 파이프라인은 이번 스코프 밖).

import { generateId } from '../utils/id.js';

export const PROJECT_STATUS = {
  NEGOTIATION: 'negotiation',
  IN_PROGRESS: 'inProgress',
  COMPLETED: 'completed',
};

export const PROJECT_STATUS_LABEL = {
  [PROJECT_STATUS.NEGOTIATION]: '협의',
  [PROJECT_STATUS.IN_PROGRESS]: '진행중',
  [PROJECT_STATUS.COMPLETED]: '완료',
};

export const PROJECT_STATUS_ORDER = [
  PROJECT_STATUS.NEGOTIATION,
  PROJECT_STATUS.IN_PROGRESS,
  PROJECT_STATUS.COMPLETED,
];

export function createProject({
  customerId,
  name,
  description = '',
  contractAmount,
  status = PROJECT_STATUS.IN_PROGRESS,
  startDate,
  endDate,
}) {
  return {
    id: generateId('project'),
    customerId,
    name: name.trim(),
    description: (description ?? '').trim(),
    contractAmount: Number(contractAmount),
    status,
    startDate,
    endDate,
    createdAt: new Date().toISOString(),
  };
}

/** @returns {string[]} 오류 메시지 목록 (비어있으면 유효함) */
export function validateProject({ customerId, name, contractAmount, status, startDate, endDate }) {
  const errors = [];
  if (!customerId) errors.push('고객을 선택하거나 새로 추가해주세요.');
  if (!name || !name.trim()) errors.push('프로젝트명을 입력해주세요.');

  const amount = Number(contractAmount);
  if (contractAmount === '' || contractAmount == null || Number.isNaN(amount) || amount <= 0) {
    errors.push('계약 금액은 0보다 커야 합니다.');
  }

  if (!PROJECT_STATUS_ORDER.includes(status)) errors.push('상태를 선택해주세요.');

  if (!startDate) errors.push('시작일을 입력해주세요.');
  if (!endDate) errors.push('종료일을 입력해주세요.');
  if (startDate && endDate && startDate > endDate) {
    errors.push('종료일은 시작일보다 빠를 수 없습니다.');
  }

  return errors;
}
