// 프로젝트 목록 화면 렌더링과, 신규 고객/프로젝트 등록 모달을 담당한다.
// (고객은 프로젝트 등록 폼 안에서 기존 고객 선택 또는 신규 고객 추가로 함께 관리한다.)

import { getState, addCustomer, addProject } from '../state/store.js';
import { createCustomer, validateCustomer } from '../models/customer.js';
import { createProject, validateProject, PROJECT_STATUS, PROJECT_STATUS_LABEL, PROJECT_STATUS_ORDER } from '../models/project.js';
import { formatCurrency } from '../utils/currency.js';
import { escapeHtml } from '../utils/sanitize.js';
import { icons } from '../utils/icons.js';

const NEW_CUSTOMER_VALUE = '__new__';

export function renderProjectListView(container) {
  container.innerHTML = `
    <button type="button" class="btn-primary" id="openAddProjectBtn">${icons.plus()} 새 프로젝트 등록</button>
    <div id="projectListArea"></div>
  `;

  renderList();

  document.getElementById('openAddProjectBtn').addEventListener('click', () => {
    openAddProjectModal();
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

  const cards = [...state.projects]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((project) => {
      const customer = state.customers.find((c) => c.id === project.customerId);
      return `
        <button type="button" class="card project-card" data-project-id="${project.id}">
          <span class="project-card__top">
            <span class="list-item__icon">${icons.folder()}</span>
            <span class="badge badge--neutral">${PROJECT_STATUS_LABEL[project.status] ?? project.status}</span>
          </span>
          <span class="project-card__title">${escapeHtml(project.name)}</span>
          <span class="project-card__sub">${escapeHtml(customer ? customer.name : '고객 미지정')}</span>
          <span class="project-card__amount">${formatCurrency(project.contractAmount)}</span>
        </button>`;
    })
    .join('');

  area.innerHTML = `<div class="project-grid">${cards}</div>`;

  area.querySelectorAll('[data-project-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.location.hash = `#/projects/${btn.getAttribute('data-project-id')}`;
    });
  });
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
              <option value="${NEW_CUSTOMER_VALUE}">+ 새 고객 추가</option>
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
          <div class="form-field">
            <label for="projectStatus">상태</label>
            <select id="projectStatus">${statusOptions}</select>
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

  const customerSelect = document.getElementById('customerSelect');
  const newCustomerField = document.getElementById('newCustomerField');
  customerSelect.addEventListener('change', () => {
    newCustomerField.hidden = customerSelect.value !== NEW_CUSTOMER_VALUE;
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
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;

    if (!selectedCustomer) {
      showError('고객을 선택하거나 새로 추가해주세요.');
      return;
    }

    if (selectedCustomer === NEW_CUSTOMER_VALUE) {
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
    if (selectedCustomer === NEW_CUSTOMER_VALUE) {
      const customer = createCustomer({ name: newCustomerName });
      addCustomer(customer);
      customerId = customer.id;
    }

    addProject(createProject({ customerId, name, description, contractAmount, status, startDate, endDate }));
    close();
  });
}
