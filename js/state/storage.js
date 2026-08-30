// localStorage 읽기/쓰기 전담 래퍼. 직렬화·역직렬화와 스키마 버전 마이그레이션,
// JSON 내보내기/불러오기(백업·복원)를 담당한다. 다른 레이어는 이 파일을 통해서만 localStorage에 접근한다.

import { SCHEMA_VERSION, STORAGE_KEY, createEmptyData } from '../../data/schema.js';
import { normalizeProject } from '../models/project.js';
import { normalizeCustomer } from '../models/customer.js';

// 향후 스키마가 바뀌면 여기에 버전별 변환 단계를 추가한다. (현재는 v1만 존재)
// schemaVersion이 그대로여도, project에 태그/중요도처럼 나중에 추가된 필드는
// normalizeProject()로 항상 기본값을 채워 넣는다 (예전 데이터와의 하위 호환).
function migrate(data) {
  if (!data || typeof data !== 'object') return createEmptyData();
  if (!Array.isArray(data.customers) || !Array.isArray(data.projects) || !Array.isArray(data.payments)) {
    return createEmptyData();
  }
  return {
    schemaVersion: SCHEMA_VERSION,
    customers: data.customers.map(normalizeCustomer),
    projects: data.projects.map(normalizeProject),
    payments: data.payments,
  };
}

export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyData();
    return migrate(JSON.parse(raw));
  } catch (error) {
    console.error('[storage] 데이터를 불러오지 못했습니다:', error);
    return createEmptyData();
  }
}

export function saveData(data) {
  try {
    const payload = { ...data, schemaVersion: SCHEMA_VERSION };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch (error) {
    console.error('[storage] 데이터를 저장하지 못했습니다:', error);
    return false;
  }
}

export function exportDataAsJson(data) {
  return JSON.stringify({ ...data, schemaVersion: SCHEMA_VERSION }, null, 2);
}

export function parseImportedJson(jsonText) {
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('JSON 형식이 올바르지 않습니다.');
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('올바르지 않은 데이터 형식입니다.');
  }
  if (!Array.isArray(parsed.customers) || !Array.isArray(parsed.projects) || !Array.isArray(parsed.payments)) {
    throw new Error('필수 항목(customers/projects/payments)이 없습니다.');
  }
  return migrate(parsed);
}
