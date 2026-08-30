// 프로젝트 목록 화면 렌더링 — 검색/태그·중요도 필터/정렬, 신규 고객/프로젝트 등록 모달을 담당한다.
// (고객은 프로젝트 등록 폼 안에서 기존 고객 선택 또는 신규 고객 추가로 함께 관리한다.)

import { getState, addCustomer, addProject } from '../state/store.js';
import { createCustomer, validateCustomer, NEW_CUSTOMER_OPTION_VALUE } from '../models/customer.js';
import {
  createProject,
  validateProject,
  PROJECT_STATUS,
  PROJECT_STATUS_LABEL,
  PROJECT_STATUS_ORDER,
  PROJECT_PRIORITY,
  PROJECT_PRIORITY_LABEL,
  PROJECT_PRIORITY_SELECT_ORDER,
  PROJECT_PRIORITY_SORT_ORDER,
} from '../models/project.js';
import { getAllTags, filterAndSortProjects } from '../services/projectSearchService.js';
import { createTagInput } from './tagInputView.js';
import { formatCurrency } from '../utils/currency.js';
import { escapeHtml } from '../utils/sanitize.js';
import { icons } from '../utils/icons.js';

const SEARCH_DEBOUNCE_MS = 250;

// 검색어/필터/정렬은 이 화면을 다시 그릴 때마다(스토어 변경 등) 유지되어야 하므로 모듈 스코프에 둔다.
let searchQuery = '';
const selectedTagFilters = new Set();
const selectedPriorityFilters = new Set();
let sortMode = 'default'; // 'default' | 'priority'
let searchDebounceTimer = null;

export function renderProjectListView(container) {
  container.innerHTML = `
    <button type="button" class="btn-primary" id="openAddProjectBtn">${icons.plus()} 새 프로젝트 등록</button>
    <div id="projectSearchArea"></div>
    <div id="projectListArea"></div>
  `;

  renderSearchPanel();
  renderList();

  document.getElementById('openAddProjectBtn').addEventListener('click', () => {
    openAddProjectModal();
  });

  // 검색/필터/정렬이 바뀔 때마다 renderList()가 #projectListArea의 내용을 통째로 다시 그리므로,
  // 카드 하나하나에 직접 리스너를 매번 새로 붙이는 대신 부모(container)에 한 번만 위임 바인딩한다.
  // (카드 자체가 지워졌다 새로 생기는 것과 무관하게 항상 살아있는 상위 요소에 붙이는 것이 핵심.)
  container.addEventListener('click', (event) => {
    const card = event.target.closest('[data-project-id]');
    if (!card) return;
    window.location.hash = `#/projects/${card.getAttribute('data-project-id')}`;
  });
}

function renderSearchPanel() {
  const state = getState();
  const area = document.getElementById('projectSearchArea');

  if (state.projects.length === 0) {
    area.innerHTML = '';
    return;
  }

  const allTags = getAllTags(state.projects);

  area.innerHTML = `
    <div class="card project-search">
      <div class="project-search__input-row">
        <span class="project-search__icon">${icons.search()}</span>
        <input
          type="text"
          id="projectSearchInput"
          class="project-search__input"
          placeholder="프로젝트명, 고객명, 태그로 검색"
          value="${escapeHtml(searchQuery)}"
        />
      </div>

      <div class="project-search__filters">
        <select id="projectSortSelect" class="project-search__sort">
          <option value="default" ${sortMode === 'default' ? 'selected' : ''}>최신순</option>
          <option value="priority" ${sortMode === 'priority' ? 'selected' : ''}>중요도순</option>
        </select>

        <div class="project-search__priority-filters">
          ${PROJECT_PRIORITY_SORT_ORDER.map(
            (p) => `
            <label class="filter-check">
              <input type="checkbox" data-priority-filter="${p}" ${selectedPriorityFilters.has(p) ? 'checked' : ''} />
              <span>${PROJECT_PRIORITY_LABEL[p]}</span>
            </label>`
          ).join('')}
        </div>
      </div>

      ${
        allTags.length > 0
          ? `<div class="project-search__tags">
              ${allTags
                .map(
                  (tag) => `
                <button type="button" class="tag-filter-chip ${selectedTagFilters.has(tag) ? 'is-active' : ''}" data-tag-filter="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`
                )
                .join('')}
            </div>`
          : ''
      }
    </div>
  `;

  document.getElementById('projectSearchInput').addEventListener('input', (event) => {
    searchQuery = event.target.value;
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(renderList, SEARCH_DEBOUNCE_MS);
  });

  document.getElementById('projectSortSelect').addEventListener('change', (event) => {
    sortMode = event.target.value;
    renderList();
  });

  area.querySelectorAll('[data-priority-filter]').forEach((checkbox) => {
    checkbox.addEventListener('change', () => {
      const value = checkbox.getAttribute('data-priority-filter');
      if (checkbox.checked) selectedPriorityFilters.add(value);
      else selectedPriorityFilters.delete(value);
      renderList();
    });
  });

  area.querySelectorAll('[data-tag-filter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const value = chip.getAttribute('data-tag-filter');
      if (selectedTagFilters.has(value)) selectedTagFilters.delete(value);
      else selectedTagFilters.add(value);
      chip.classList.toggle('is-active');
      renderList();
    });
  });
}

function renderList() {
  const state = getState();
  const area = document.getElementById('projectListArea');

  if (state.projects.length === 0) {
    area.innerHTML = `
      <div class="empty-state">
        <span class="empty-state__icon">${icons.folder()}</span>
        <p class="empty-state__title">아직 등록된 프로젝트가 없어요</p>
        <p class="empty-state__desc">첫 프로젝트를 등록하고 결제 일정을 관리해보세요.</p>
      </div>`;
    return;
  }

  const filtered = filterAndSortProjects(state.projects, state.customers, {
    query: searchQuery,
    tagFilters: selectedTagFilters,
    priorityFilters: selectedPriorityFilters,
    sortMode,
  });

  if (filtered.length === 0) {
    area.innerHTML = `
      <div class="empty-state">
        <span class="empty-state__icon">${icons.search()}</span>
        <p class="empty-state__title">검색 결과가 없어요</p>
        <p class="empty-state__desc">검색어나 필터 조건을 바꿔보세요.</p>
      </div>`;
    return;
  }

  const cards = filtered.map((project) => renderProjectCard(project, state)).join('');
  area.innerHTML = `<div class="project-grid">${cards}</div>`;
  // 카드 클릭은 renderProjectListView()에서 container에 위임 바인딩한 리스너가 처리한다.
}

function renderProjectCard(project, state) {
  const customer = state.customers.find((c) => c.id === project.customerId);
  const tagsHtml =
    project.tags.length > 0
      ? `<span class="project-card__tags">${project.tags
          .map((tag) => `<span class="tag-chip tag-chip--readonly">${escapeHtml(tag)}</span>`)
          .join('')}</span>`
      : '';

  return `
    <button type="button" class="card project-card" data-project-id="${project.id}">
      <span class="project-card__top">
        <span class="list-item__icon">${icons.folder()}</span>
        <span class="project-card__badges">
          ${renderPriorityBadge(project.priority)}
          <span class="badge badge--neutral">${escapeHtml(PROJECT_STATUS_LABEL[project.status] ?? '알 수 없음')}</span>
        </span>
      </span>
      <span class="project-card__title">${escapeHtml(project.name)}</span>
      <span class="project-card__sub">${escapeHtml(customer ? customer.name : '고객 미지정')}</span>
      ${tagsHtml}
      <span class="project-card__amount">${formatCurrency(project.contractAmount)}</span>
    </button>`;
}

function renderPriorityBadge(priority) {
  if (priority === PROJECT_PRIORITY.URGENT) return `<span class="badge badge--urgent">긴급</span>`;
  if (priority === PROJECT_PRIORITY.IMPORTANT) return `<span class="badge badge--important">중요</span>`;
  return '';
}

function openAddProjectModal() {
  const state = getState();
  const modalRoot = document.getElementById('modal-root');

  const customerOptions = state.customers
    .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
    .join('');

  const statusOptions = PROJECT_STATUS_ORDER
    .map((s) => `<option value="${s}" ${s === PROJECT_STATUS.IN_PROGRESS ? 'selected' : ''}>${PROJECT_STATUS_LABEL[s]}</option>`)
    .join('');

  const priorityOptions = PROJECT_PRIORITY_SELECT_ORDER
    .map((p) => `<option value="${p}" ${p === PROJECT_PRIORITY.NORMAL ? 'selected' : ''}>${PROJECT_PRIORITY_LABEL[p]}</option>`)
    .join('');

  modalRoot.innerHTML = `
    <div class="modal-overlay" id="projectModalOverlay">
      <div class="modal-sheet">
        <div class="modal-header">
          <h2>새 프로젝트 등록</h2>
          <button type="button" class="icon-button" id="projectModalClose" aria-label="닫기">${icons.close()}</button>
        </div>
        <form id="projectForm" novalidate>
          <div class="form-field">
            <label for="customerSelect">고객</label>
            <select id="customerSelect">
              <option value="">고객을 선택하세요</option>
              ${customerOptions}
              <option value="${NEW_CUSTOMER_OPTION_VALUE}">+ 새 고객 추가</option>
            </select>
          </div>
          <div class="form-field" id="newCustomerField" hidden>
            <label for="newCustomerName">신규 고객명</label>
            <input type="text" id="newCustomerName" placeholder="고객명을 입력하세요" />
          </div>
          <div class="form-field">
            <label for="projectName">프로젝트명</label>
            <input type="text" id="projectName" placeholder="예: 브랜드 웹사이트 리뉴얼" />
          </div>
          <div class="form-field">
            <label for="projectDescription">설명</label>
            <textarea id="projectDescription" rows="3" placeholder="프로젝트에 대한 간단한 설명 (선택)"></textarea>
          </div>
          <div class="form-field">
            <label for="contractAmount">계약 금액</label>
            <input type="number" id="contractAmount" min="0" step="1" placeholder="0" />
          </div>
          <div class="form-row">
            <div class="form-field">
              <label for="projectStatus">상태</label>
              <select id="projectStatus">${statusOptions}</select>
            </div>
            <div class="form-field">
              <label for="projectPriority">중요도</label>
              <select id="projectPriority">${priorityOptions}</select>
            </div>
          </div>
          <div class="form-field">
            <label>태그</label>
            <div id="projectTagsInput"></div>
          </div>
          <div class="form-row">
            <div class="form-field">
              <label for="startDate">시작일</label>
              <input type="date" id="startDate" />
            </div>
            <div class="form-field">
              <label for="endDate">종료일</label>
              <input type="date" id="endDate" />
            </div>
          </div>
          <p class="form-error" id="projectFormError" hidden></p>
          <button type="submit" class="btn-primary">등록하기</button>
        </form>
      </div>
    </div>`;

  const close = () => {
    modalRoot.innerHTML = '';
  };

  document.getElementById('projectModalClose').addEventListener('click', close);
  document.getElementById('projectModalOverlay').addEventListener('click', (event) => {
    if (event.target.id === 'projectModalOverlay') close();
  });

  const tagInput = createTagInput(document.getElementById('projectTagsInput'), []);

  const customerSelect = document.getElementById('customerSelect');
  const newCustomerField = document.getElementById('newCustomerField');
  customerSelect.addEventListener('change', () => {
    newCustomerField.hidden = customerSelect.value !== NEW_CUSTOMER_OPTION_VALUE;
  });

  document.getElementById('projectForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const errorEl = document.getElementById('projectFormError');
    const showError = (message) => {
      errorEl.textContent = message;
      errorEl.hidden = false;
    };

    const selectedCustomer = customerSelect.value;
    const newCustomerName = document.getElementById('newCustomerName').value;
    const name = document.getElementById('projectName').value;
    const description = document.getElementById('projectDescription').value;
    const contractAmount = document.getElementById('contractAmount').value;
    const status = document.getElementById('projectStatus').value;
    const priority = document.getElementById('projectPriority').value;
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;

    if (!selectedCustomer) {
      showError('고객을 선택하거나 새로 추가해주세요.');
      return;
    }

    if (selectedCustomer === NEW_CUSTOMER_OPTION_VALUE) {
      const customerErrors = validateCustomer({ name: newCustomerName });
      if (customerErrors.length > 0) {
        showError(customerErrors[0]);
        return;
      }
    }

    const projectErrors = validateProject({
      customerId: selectedCustomer,
      name,
      contractAmount,
      status,
      startDate,
      endDate,
    });
    if (projectErrors.length > 0) {
      showError(projectErrors[0]);
      return;
    }

    let customerId = selectedCustomer;
    if (selectedCustomer === NEW_CUSTOMER_OPTION_VALUE) {
      const customer = createCustomer({ name: newCustomerName });
      addCustomer(customer);
      customerId = customer.id;
    }

    addProject(
      createProject({
        customerId,
        name,
        description,
        contractAmount,
        status,
        priority,
        tags: tagInput.getTags(),
        startDate,
        endDate,
      })
    );
    close();
  });
}
