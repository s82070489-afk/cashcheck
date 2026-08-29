// 프로젝트 목록 검색/태그·중요도 필터/정렬 계산 로직. 완전히 클라이언트 사이드로만 동작한다 (서버 호출 없음).

import { PROJECT_PRIORITY_SORT_ORDER } from '../models/project.js';

function normalizeSearchText(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/\s+/g, '');
}

// 등록된 모든 프로젝트에서 쓰인 태그를 중복 없이, 가나다순으로 모은다 (태그 필터 선택지용).
export function getAllTags(projects) {
  const set = new Set();
  projects.forEach((project) => project.tags.forEach((tag) => set.add(tag)));
  return [...set].sort((a, b) => a.localeCompare(b, 'ko'));
}

/**
 * @param {object[]} projects
 * @param {object[]} customers
 * @param {{ query: string, tagFilters: Set<string>, priorityFilters: Set<string>, sortMode: 'default'|'priority' }} options
 */
export function filterAndSortProjects(projects, customers, { query, tagFilters, priorityFilters, sortMode }) {
  const normalizedQuery = normalizeSearchText(query);
  const customerNameById = new Map(customers.map((c) => [c.id, c.name]));

  const filtered = projects.filter((project) => {
    if (normalizedQuery) {
      const customerName = customerNameById.get(project.customerId) ?? '';
      const haystack = normalizeSearchText([project.name, customerName, ...project.tags].join(' '));
      if (!haystack.includes(normalizedQuery)) return false;
    }
    if (tagFilters.size > 0 && !project.tags.some((tag) => tagFilters.has(tag))) return false;
    if (priorityFilters.size > 0 && !priorityFilters.has(project.priority)) return false;
    return true;
  });

  if (sortMode === 'priority') {
    return filtered.sort((a, b) => {
      const rankDiff = PROJECT_PRIORITY_SORT_ORDER.indexOf(a.priority) - PROJECT_PRIORITY_SORT_ORDER.indexOf(b.priority);
      if (rankDiff !== 0) return rankDiff;
      return a.createdAt < b.createdAt ? 1 : -1;
    });
  }

  return filtered.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}
