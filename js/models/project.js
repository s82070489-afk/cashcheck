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

export const PROJECT_PRIORITY = {
  NORMAL: 'normal',
  IMPORTANT: 'important',
  URGENT: 'urgent',
};

export const PROJECT_PRIORITY_LABEL = {
  [PROJECT_PRIORITY.NORMAL]: '일반',
  [PROJECT_PRIORITY.IMPORTANT]: '중요',
  [PROJECT_PRIORITY.URGENT]: '긴급',
};

// 선택 폼(드롭다운)에서 보여줄 순서: 낮음 → 높음
export const PROJECT_PRIORITY_SELECT_ORDER = [
  PROJECT_PRIORITY.NORMAL,
  PROJECT_PRIORITY.IMPORTANT,
  PROJECT_PRIORITY.URGENT,
];

// 목록 "중요도순" 정렬에서 쓰는 순서: 긴급 → 중요 → 일반
export const PROJECT_PRIORITY_SORT_ORDER = [
  PROJECT_PRIORITY.URGENT,
  PROJECT_PRIORITY.IMPORTANT,
  PROJECT_PRIORITY.NORMAL,
];

export const MAX_TAGS_PER_PROJECT = 10;

// 자유 입력 태그를 정리한다: 공백 제거, 빈 값 제외, 대소문자 무시 중복 제거, 개수 제한.
export function normalizeTags(tags) {
  if (!Array.isArray(tags)) return [];
  const seen = new Set();
  const result = [];
  for (const raw of tags) {
    const tag = String(raw ?? '').trim();
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(tag);
    if (result.length >= MAX_TAGS_PER_PROJECT) break;
  }
  return result;
}

// 예전 데이터(태그/중요도 필드가 아예 없던 시절)나 외부에서 불러온 JSON에 알 수 없는/형식이 다른
// status 값(예: "in_progress")이 들어와도, 매핑에 없는 원본 문자열을 그대로 화면에 노출하는 대신
// 안전한 기본 상태로 맞춰서 배지·드롭다운이 깨지지 않게 한다.
export function normalizeProject(project) {
  return {
    ...project,
    tags: normalizeTags(project.tags),
    priority: Object.values(PROJECT_PRIORITY).includes(project.priority)
      ? project.priority
      : PROJECT_PRIORITY.NORMAL,
    status: PROJECT_STATUS_ORDER.includes(project.status) ? project.status : PROJECT_STATUS.IN_PROGRESS,
  };
}

export function createProject({
  customerId,
  name,
  description = '',
  contractAmount,
  status = PROJECT_STATUS.IN_PROGRESS,
  tags = [],
  priority = PROJECT_PRIORITY.NORMAL,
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
    tags: normalizeTags(tags),
    priority: Object.values(PROJECT_PRIORITY).includes(priority) ? priority : PROJECT_PRIORITY.NORMAL,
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
