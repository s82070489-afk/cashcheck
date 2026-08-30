// 고객 목록 화면 렌더링 — 검색, 카드 리스트, 신규 고객 등록 모달을 담당한다.
// 카드 레이아웃/검색 UI는 프로젝트 목록 화면과 시각적으로 동일해야 하므로 같은 CSS 클래스
// (.project-grid, .project-search 등)를 그대로 재사용한다 (레이아웃일 뿐 프로젝트 전용 로직은 아니다).

import { getState, addCustomer } from '../state/store.js';
import { createCustomer, validateCustomer } from '../models/customer.js';
import { escapeHtml } from '../utils/sanitize.js';
import { icons } from '../utils/icons.js';

const SEARCH_DEBOUNCE_MS = 250;

// 검색어는 이 화면을 다시 그릴 때마다(스토어 변경 등) 유지되어야 하므로 모듈 스코프에 둔다.
let searchQuery = '';
let searchDebounceTimer = null;

export function renderCustomerListView(container, { navigate }) {
  container.innerHTML = `
    <button type="button" class="btn-primary" id="openAddCustomerBtn">${icons.plus()} 새 고객 등록</button>
    <div id="customerSearchArea"></div>
    <div id="customerListArea"></div>
  `;

  renderSearchPanel();
  renderList();

  document.getElementById('openAddCustomerBtn').addEventListener('click', () => {
    openAddCustomerModal();
  });

  // 카드 하나하나가 검색/렌더로 지워졌다 새로 생기므로, 항상 살아있는 container에 위임 바인딩한다.
  container.addEventListener('click', (event) => {
    const card = event.target.closest('[data-customer-id]');
    if (!card) return;
    navigate(`#/customers/${card.getAttribute('data-customer-id')}`);
  });
}

function renderSearchPanel() {
  const state = getState();
  const area = document.getElementById('customerSearchArea');

  if (state.customers.length === 0) {
    area.innerHTML = '';
    return;
  }

  area.innerHTML = `
    <div class="card project-search">
      <div class="project-search__input-row">
        <span class="project-search__icon">${icons.search()}</span>
        <input
          type="text"
          id="customerSearchInput"
          class="project-search__input"
          placeholder="이름, 이메일, 전화번호로 검색"
          value="${escapeHtml(searchQuery)}"
        />
      </div>
    </div>
  `;

  document.getElementById('customerSearchInput').addEventListener('input', (event) => {
    searchQuery = event.target.value;
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(renderList, SEARCH_DEBOUNCE_MS);
  });
}

function filterCustomers(customers, query) {
  const q = query.trim().toLowerCase();
  if (!q) return customers;
  return customers.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q)
  );
}

function renderList() {
  const state = getState();
  const area = document.getElementById('customerListArea');

  if (state.customers.length === 0) {
    area.innerHTML = `
      <div class="empty-state">
        <span class="empty-state__icon">${icons.user()}</span>
        <p class="empty-state__title">아직 등록된 고객이 없어요</p>
        <p class="empty-state__desc">프로젝트를 등록할 때 함께 추가하거나, 여기서 먼저 등록해보세요.</p>
      </div>`;
    return;
  }

  const filtered = filterCustomers(state.customers, searchQuery).slice().sort((a, b) => a.name.localeCompare(b.name, 'ko'));

  if (filtered.length === 0) {
    area.innerHTML = `
      <div class="empty-state">
        <span class="empty-state__icon">${icons.search()}</span>
        <p class="empty-state__title">검색 결과가 없어요</p>
        <p class="empty-state__desc">검색어를 바꿔보세요.</p>
      </div>`;
    return;
  }

  const cards = filtered.map((customer) => renderCustomerCard(customer, state)).join('');
  area.innerHTML = `<div class="project-grid">${cards}</div>`;
}

function renderCustomerCard(customer, state) {
  const projectCount = state.projects.filter((p) => p.customerId === customer.id).length;

  return `
    <button type="button" class="card project-card" data-customer-id="${customer.id}">
      <span class="project-card__top">
        <span class="list-item__icon">${icons.user()}</span>
        <span class="project-card__badges">
          <span class="badge badge--neutral">${projectCount}개 프로젝트</span>
        </span>
      </span>
      <span class="project-card__title">${escapeHtml(customer.name)}</span>
      ${customer.email ? `<span class="card-contact-row">${icons.mail()}${escapeHtml(customer.email)}</span>` : ''}
      ${customer.phone ? `<span class="card-contact-row">${icons.phone()}${escapeHtml(customer.phone)}</span>` : ''}
    </button>`;
}

function openAddCustomerModal() {
  const modalRoot = document.getElementById('modal-root');

  modalRoot.innerHTML = `
    <div class="modal-overlay" id="customerModalOverlay">
      <div class="modal-sheet">
        <div class="modal-header">
          <h2>새 고객 등록</h2>
          <button type="button" class="icon-button" id="customerModalClose" aria-label="닫기">${icons.close()}</button>
        </div>
        <form id="customerForm" novalidate>
          <div class="form-field">
            <label for="newCustomerName">이름</label>
            <input type="text" id="newCustomerName" placeholder="고객명을 입력하세요" />
          </div>
          <div class="form-field">
            <label for="newCustomerEmail">이메일</label>
            <input type="email" id="newCustomerEmail" placeholder="이메일 (선택)" />
          </div>
          <div class="form-field">
            <label for="newCustomerPhone">전화번호</label>
            <input type="tel" id="newCustomerPhone" placeholder="전화번호 (선택)" />
          </div>
          <div class="form-field">
            <label for="newCustomerMemo">메모</label>
            <textarea id="newCustomerMemo" rows="3" placeholder="메모 (선택)"></textarea>
          </div>
          <p class="form-error" id="customerFormError" hidden></p>
          <button type="submit" class="btn-primary">등록하기</button>
        </form>
      </div>
    </div>`;

  const close = () => {
    modalRoot.innerHTML = '';
  };

  document.getElementById('customerModalClose').addEventListener('click', close);
  document.getElementById('customerModalOverlay').addEventListener('click', (event) => {
    if (event.target.id === 'customerModalOverlay') close();
  });

  document.getElementById('customerForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const errorEl = document.getElementById('customerFormError');

    const name = document.getElementById('newCustomerName').value;
    const email = document.getElementById('newCustomerEmail').value;
    const phone = document.getElementById('newCustomerPhone').value;
    const memo = document.getElementById('newCustomerMemo').value;

    const errors = validateCustomer({ name });
    if (errors.length > 0) {
      errorEl.textContent = errors[0];
      errorEl.hidden = false;
      return;
    }

    addCustomer(createCustomer({ name, email, phone, memo }));
    close();
  });
}
