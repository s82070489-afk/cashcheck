// localStorage에 저장되는 CashCheck 데이터의 스키마 버전과 기본(빈) 구조를 정의한다.
// 구조가 바뀌면 SCHEMA_VERSION을 올리고 storage.js의 migrate()에 마이그레이션 단계를 추가한다.

export const SCHEMA_VERSION = 1;

export const STORAGE_KEY = 'cashcheck:data';

/**
 * @typedef {Object} Customer
 * @property {string} id
 * @property {string} name
 * @property {string} createdAt - ISO 8601 문자열
 *
 * @typedef {Object} Project
 * @property {string} id
 * @property {string} customerId
 * @property {string} name
 * @property {string} description
 * @property {number} contractAmount
 * @property {'negotiation'|'inProgress'|'completed'} status
 * @property {string} startDate - 'YYYY-MM-DD'
 * @property {string} endDate - 'YYYY-MM-DD'
 * @property {string} createdAt
 *
 * @typedef {Object} Payment
 * @property {string} id
 * @property {string} projectId
 * @property {string} name - 자유 텍스트 (예: 선금, 중도금, 잔금)
 * @property {number} amount
 * @property {string} dueDate - 'YYYY-MM-DD'
 * @property {boolean} isPaid
 * @property {string|null} actualPaidDate - 'YYYY-MM-DD' | null
 * @property {string} createdAt
 */

export function createEmptyData() {
  return {
    schemaVersion: SCHEMA_VERSION,
    customers: [],
    projects: [],
    payments: [],
  };
}
