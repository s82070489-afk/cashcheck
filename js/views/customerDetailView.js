// 고객 상세 화면 — 좌(이름/이메일/전화/메모 편집 폼) / 우(연결된 프로젝트 목록 + 계약금액) 2컬럼.
// 개요 탭이 없는 프로젝트 상세의 축소판이라, 같은 .overview-grid/.overview-form-card/.status-card
// 레이아웃 클래스를 그대로 재사용한다.

import { getState, updateCustomer } from '../state/store.js';
import { validateCustomer } from '../models/customer.js';
import { PROJECT_STATUS_LABEL } from '../models/project.js';
import { formatCurrency } from '../utils/currency.js';
import { escapeHtml } from '../utils/sanitize.js';
import { icons } from '../utils/icons.js';

export function renderCustomerDetailView(container, { customerId, navigate }) {
  const state = getState();
  const customer = state.customers.find((c) => c.id === customerId);

  if (!customer) {
    container.innerHTML = `
      <div class="empty-state">
        <p class="empty-state__title">고객을 찾을 수 없어요</p>
        <button type="button" class="btn-primary" id="backToCustomersBtn">고객 목록으로</button>
      </div>`;
    document.getElementById('backToCustomersBtn').addEventListener('click', () => navigate('#/customers'));
    return;
  }

  const projects = state.projects.filter((p) => p.customerId === customer.id);

  container.innerHTML = `
    <section class="detail-header">
      <div class="detail-header__row">
        <div class="detail-header__identity">
          <p class="detail-customer">고객</p>
          <h2 class="detail-title">${escapeHtml(customer.name)}</h2>
        </div>
      </div>
    </section>

    <form id="customerEditForm" class="overview-grid" novalidate>
      <div class="card overview-form-card">
        <div class="form-field">
          <label for="editCustomerName">이름</label>
          <input type="text" id="editCustomerName" value="${escapeHtml(customer.name)}" />
        </div>
        <div class="form-field">
          <label for="editCustomerEmail">이메일</label>
          <input type="email" id="editCustomerEmail" value="${escapeHtml(customer.email)}" placeholder="이메일 (선택)" />
        </div>
        <div class="form-field">
          <label for="editCustomerPhone">전화번호</label>
          <input type="tel" id="editCustomerPhone" value="${escapeHtml(customer.phone)}" placeholder="전화번호 (선택)" />
        </div>
        <div class="form-field">
          <label for="editCustomerMemo">메모</label>
          <textarea id="editCustomerMemo" rows="4" placeholder="메모 (선택)">${escapeHtml(customer.memo)}</textarea>
        </div>
      </div>

      <div class="card status-card">
        <h3 class="section-title">연결된 프로젝트</h3>
        <div class="list-card" id="customerProjectsArea"></div>
        <p class="form-error" id="customerEditFormError" hidden></p>
        <button type="submit" class="btn-primary">저장</button>
      </div>
    </form>
  `;

  renderLinkedProjects(projects);

  container.querySelectorAll('[data-project-link]').forEach((row) => {
    row.addEventListener('click', () => navigate(`#/projects/${row.getAttribute('data-project-link')}`));
  });

  document.getElementById('customerEditForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const errorEl = document.getElementById('customerEditFormError');

    const name = document.getElementById('editCustomerName').value;
    const email = document.getElementById('editCustomerEmail').value;
    const phone = document.getElementById('editCustomerPhone').value;
    const memo = document.getElementById('editCustomerMemo').value;

    const errors = validateCustomer({ name });
    if (errors.length > 0) {
      errorEl.textContent = errors[0];
      errorEl.hidden = false;
      return;
    }
    errorEl.hidden = true;

    updateCustomer(customer.id, {
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      memo: memo.trim(),
    });
  });
}

function renderLinkedProjects(projects) {
  const area = document.getElementById('customerProjectsArea');

  if (projects.length === 0) {
    area.innerHTML = `<p class="empty-inline">연결된 프로젝트가 없어요.</p>`;
    return;
  }

  area.innerHTML = projects
    .map(
      (project) => `
      <button type="button" class="list-item list-item--button" data-project-link="${project.id}">
        <span class="list-item__icon">${icons.folder()}</span>
        <span class="list-item__body">
          <span class="list-item__title">${escapeHtml(project.name)}</span>
          <span class="list-item__sub">${escapeHtml(PROJECT_STATUS_LABEL[project.status] ?? '알 수 없음')}</span>
        </span>
        <span class="list-item__amount">${formatCurrency(project.contractAmount)}</span>
      </button>`
    )
    .join('');
}
