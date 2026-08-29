// 고객 데이터 모델 생성과 입력값 유효성 검사를 담당한다.

import { generateId } from '../utils/id.js';

export function createCustomer({ name }) {
  return {
    id: generateId('customer'),
    name: name.trim(),
    createdAt: new Date().toISOString(),
  };
}

/** @returns {string[]} 오류 메시지 목록 (비어있으면 유효함) */
export function validateCustomer({ name }) {
  const errors = [];
  if (!name || !name.trim()) {
    errors.push('고객명을 입력해주세요.');
  }
  return errors;
}
