// 고객 데이터 모델 생성과 입력값 유효성 검사를 담당한다.

import { generateId } from '../utils/id.js';

// 프로젝트 등록/수정 폼의 고객 select에서 "새 고객 추가"를 고르면 이 값이 들어온다.
// 두 화면(등록/수정)이 같은 문자열에 의존하므로 매직 스트링을 중복 정의하지 않도록 여기서 export한다.
export const NEW_CUSTOMER_OPTION_VALUE = '__new__';

export function createCustomer({ name, email = '', phone = '', memo = '' }) {
  return {
    id: generateId('customer'),
    name: name.trim(),
    email: (email ?? '').trim(),
    phone: (phone ?? '').trim(),
    memo: (memo ?? '').trim(),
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

// 예전 데이터(이메일/전화번호/메모 필드가 없던 시절)를 불러와도 에러 없이 동작하도록
// 항상 기본값을 채워 넣는다 (normalizeProject와 동일한 패턴).
export function normalizeCustomer(customer) {
  return {
    ...customer,
    email: customer.email ?? '',
    phone: customer.phone ?? '',
    memo: customer.memo ?? '',
  };
}
