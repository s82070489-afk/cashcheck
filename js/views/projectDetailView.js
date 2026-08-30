// 프로젝트 상세 화면 — 헤더(이름/고객/금액/삭제) + 개요/결제 2탭.
// 개요 탭: 좌(프로젝트 정보 폼) / 우(상태 카드: 상태 드롭다운 + 일정 요약 + 저장) 2컬럼.
// 결제 탭: 결제 회차 목록과 등록/수정(paymentFormView 위임), 입금 완료 체크.

import { getState, updateProject, deleteProject, updatePayment, addCustomer } from '../state/store.js';
import {
  validateProject,
  PROJECT_STATUS_ORDER,
  PROJECT_STATUS_LABEL,
  PROJECT_PRIORITY_SELECT_ORDER,
  PROJECT_PRIORITY_LABEL,
} from '../models/project.js';
import { createCustomer, validateCustomer, NEW_CUSTOMER_OPTION_VALUE } from '../models/customer.js';
import { getPaymentStatus, getOverdueDays, PAYMENT_STATUS } from '../models/payment.js';
import { openPaymentForm } from './paymentFormView.js';
import { openReminderMessageModal } from './reminderMessageView.js';
import { openConfirmDialog } from './confirmDialogView.js';
import { createTagInput } from './tagInputView.js';
import { formatCurrency } from '../utils/currency.js';
import { formatDateForDisplay, getTodayDateString, diffInDays } from '../utils/date.js';
import { escapeHtml } from '../utils/sanitize.js';
import { icons } from '../utils/icons.js';

export function renderProjectDetailView(container, { projectId, subTab, navigate }) {
  const state = getState();
  const project = state.projects.find((p) => p.id === projectId);

  if (!project) {
    container.innerHTML = `
      <div class="empty-state">
        <p class="empty-state__title">프로젝트를 찾을 수 없어요</p>
        <button type="button" class="btn-primary" id="backToListBtn">프로젝트 목록으로</button>
      </div>`;
    document.getElementById('backToListBtn').addEventListener('click', () => navigate('#/projects'));
    return;
  }

  const customer = state.customers.find((c) => c.id === project.customerId);
  const activeTab = subTab === 'payments' ? 'payments' : 'overview';

  container.innerHTML = `
    <section class="detail-header">
      <div class="detail-header__row">
        <div class="detail-header__identity">
          <p class="detail-customer">${escapeHtml(customer ? customer.name : '고객 미지정')}</p>
          <h2 class="detail-title">${escapeHtml(project.name)}</h2>
        </div>
        <button type="button" class="btn-danger btn-danger--inline" id="deleteProjectBtn">프로젝트 삭제</button>
      </div>
      <p class="detail-amount">${formatCurrency(project.contractAmount)}</p>
    </section>

    <div class="tabs" id="detailTabs">
      <button type="button" class="tabs__item ${activeTab === 'overview' ? 'is-active' : ''}" data-tab="overview">개요</button>
      <button type="button" class="tabs__item ${activeTab === 'payments' ? 'is-active' : ''}" data-tab="payments">결제</button>
    </div>

    <div id="detailTabContent"></div>
  `;

  document.getElementById('deleteProjectBtn').addEventListener('click', () => {
    openConfirmDialog({
      title: '프로젝트를 삭제할까요?',
      message: `'${project.name}' 프로젝트를 삭제하면 등록된 결제 회차도 함께 삭제되며, 되돌릴 수 없습니다.`,
      confirmLabel: '삭제',
      onConfirm: () => {
        deleteProject(project.id);
        navigate('#/projects');
      },
    });
  });

  document.getElementById('detailTabs').querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-tab');
      navigate(tab === 'payments' ? `#/projects/${project.id}/payments` : `#/projects/${project.id}`);
    });
  });

  if (activeTab === 'payments') {
    renderPaymentsTab(project, customer);
  } else {
    renderOverviewTab(project, customer, state);
  }
}

// ── 개요 탭 ──────────────────────────────────────────────

function renderOverviewTab(project, customer, state) {
  const area = document.getElementById('detailTabContent');

  const customerOptions = state.customers
    .map((c) => `<option value="${c.id}" ${c.id === project.customerId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`)
    .join('');
  const customerOptionsWithNew = `${customerOptions}<option value="${NEW_CUSTOMER_OPTION_VALUE}">+ 새 고객 추가</option>`;

  const statusOptions = PROJECT_STATUS_ORDER
    .map((s) => `<option value="${s}" ${s === project.status ? 'selected' : ''}>${PROJECT_STATUS_LABEL[s]}</option>`)
    .join('');

  const priorityOptions = PROJECT_PRIORITY_SELECT_ORDER
    .map((p) => `<option value="${p}" ${p === project.priority ? 'selected' : ''}>${PROJECT_PRIORITY_LABEL[p]}</option>`)
    .join('');

  area.innerHTML = `
    <form id="overviewForm" class="overview-grid" novalidate>
      <div class="card overview-form-card">
        <div class="form-field">
          <label for="editCustomerId">고객</label>
          <select id="editCustomerId">${customerOptionsWithNew}</select>
        </div>
        <div class="form-field" id="editNewCustomerField" hidden>
          <label for="editNewCustomerName">신규 고객명</label>
          <input type="text" id="editNewCustomerName" placeholder="고객명을 입력하세요" />
        </div>
        <div class="form-field">
          <label for="editProjectName">프로젝트명</label>
          <input type="text" id="editProjectName" value="${escapeHtml(project.name)}" />
        </div>
        <div class="form-field">
          <label for="editProjectDescription">설명</label>
          <textarea id="editProjectDescription" rows="3" placeholder="프로젝트에 대한 간단한 설명 (선택)">${escapeHtml(project.description ?? '')}</textarea>
        </div>
        <div class="form-field">
          <label for="editContractAmount">계약 금액</label>
          <input type="number" id="editContractAmount" min="0" step="1" value="${project.contractAmount}" />
        </div>
        <div class="form-field">
          <label>태그</label>
          <div id="editTagsInput"></div>
        </div>
        <div class="form-row">
          <div class="form-field">
            <label for="editStartDate">시작일</label>
            <input type="date" id="editStartDate" value="${project.startDate}" />
          </div>
          <div class="form-field">
            <label for="editEndDate">종료일</label>
            <input type="date" id="editEndDate" value="${project.endDate}" />
          </div>
        </div>
      </div>

      <div class="card status-card">
        <div class="form-row">
          <div class="form-field">
            <label for="editStatus">상태</label>
            <select id="editStatus">${statusOptions}</select>
          </div>
          <div class="form-field">
            <label for="editPriority">중요도</label>
            <select id="editPriority">${priorityOptions}</select>
          </div>
        </div>
        <div class="status-card__summary">
          <p class="status-card__summary-row"><span>시작일</span><span>${formatDateForDisplay(project.startDate)}</span></p>
          <p class="status-card__summary-row"><span>종료일</span><span>${formatDateForDisplay(project.endDate)}</span></p>
          <p class="status-card__summary-row"><span>남은 기간</span><span>${renderDaysLeftText(project.endDate)}</span></p>
        </div>
        <p class="form-error" id="overviewFormError" hidden></p>
        <button type="submit" class="btn-primary">저장</button>
      </div>
    </form>
  `;

  const tagInput = createTagInput(document.getElementById('editTagsInput'), project.tags);

  const editCustomerSelect = document.getElementById('editCustomerId');
  const editNewCustomerField = document.getElementById('editNewCustomerField');
  editCustomerSelect.addEventListener('change', () => {
    editNewCustomerField.hidden = editCustomerSelect.value !== NEW_CUSTOMER_OPTION_VALUE;
  });

  document.getElementById('overviewForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const errorEl = document.getElementById('overviewFormError');
    const showError = (message) => {
      errorEl.textContent = message;
      errorEl.hidden = false;
    };

    const selectedCustomer = editCustomerSelect.value;
    const newCustomerName = document.getElementById('editNewCustomerName').value;
    const name = document.getElementById('editProjectName').value;
    const description = document.getElementById('editProjectDescription').value;
    const contractAmount = document.getElementById('editContractAmount').value;
    const status = document.getElementById('editStatus').value;
    const priority = document.getElementById('editPriority').value;
    const startDate = document.getElementById('editStartDate').value;
    const endDate = document.getElementById('editEndDate').value;

    if (selectedCustomer === NEW_CUSTOMER_OPTION_VALUE) {
      const customerErrors = validateCustomer({ name: newCustomerName });
      if (customerErrors.length > 0) {
        showError(customerErrors[0]);
        return;
      }
    }

    const errors = validateProject({ customerId: selectedCustomer, name, contractAmount, status, startDate, endDate });
    if (errors.length > 0) {
      showError(errors[0]);
      return;
    }
    errorEl.hidden = true;

    let customerId = selectedCustomer;
    if (selectedCustomer === NEW_CUSTOMER_OPTION_VALUE) {
      const customer = createCustomer({ name: newCustomerName });
      addCustomer(customer);
      customerId = customer.id;
    }

    updateProject(project.id, {
      customerId,
      name: name.trim(),
      description: description.trim(),
      contractAmount: Number(contractAmount),
      status,
      priority,
      tags: tagInput.getTags(),
      startDate,
      endDate,
    });
  });
}

function renderDaysLeftText(endDate) {
  const days = diffInDays(endDate, getTodayDateString());
  if (days > 0) return `D-${days}`;
  if (days === 0) return '오늘 종료';
  return `${Math.abs(days)}일 경과`;
}

// ── 결제 탭 ──────────────────────────────────────────────

function renderPaymentsTab(project, customer) {
  const area = document.getElementById('detailTabContent');
  const payments = getState().payments.filter((p) => p.projectId === project.id);

  area.innerHTML = `
    <div class="section-header">
      <h3 class="section-title">결제 일정</h3>
      <button type="button" class="btn-inline" id="addPaymentBtn">${icons.plus()} 회차 추가</button>
    </div>
    <div id="paymentListArea" class="card list-card"></div>
  `;

  renderPaymentList(payments, project, customer);

  document.getElementById('addPaymentBtn').addEventListener('click', () => {
    openPaymentForm({ projectId: project.id });
  });
}

function renderPaymentList(payments, project, customer) {
  const area = document.getElementById('paymentListArea');
  const today = getTodayDateString();

  if (payments.length === 0) {
    area.innerHTML = `<p class="empty-inline">등록된 결제 회차가 없어요.</p>`;
    return;
  }

  const sorted = [...payments].sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0));
  area.innerHTML = sorted.map((payment) => renderPaymentRow(payment, today)).join('');

  area.querySelectorAll('.payment-row').forEach((row) => {
    row.addEventListener('click', (event) => {
      if (event.target.closest('[data-toggle-paid]')) return;
      if (event.target.closest('[data-reminder-id]')) return;
      if (event.target.closest('[data-refund-id]')) return;
      const paymentId = row.getAttribute('data-edit-payment');
      const payment = sorted.find((p) => p.id === paymentId);
      openPaymentForm({ projectId: payment.projectId, payment });
    });
  });

  area.querySelectorAll('[data-toggle-paid]').forEach((checkbox) => {
    checkbox.addEventListener('click', (event) => event.stopPropagation());
    checkbox.addEventListener('change', () => {
      const paymentId = checkbox.getAttribute('data-toggle-paid');
      if (checkbox.checked) {
        updatePayment(paymentId, { isPaid: true, actualPaidDate: getTodayDateString() });
      } else {
        updatePayment(paymentId, { isPaid: false, actualPaidDate: null });
      }
    });
  });

  area.querySelectorAll('[data-reminder-id]').forEach((btn) => {
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      const paymentId = btn.getAttribute('data-reminder-id');
      const payment = sorted.find((p) => p.id === paymentId);
      openReminderMessageModal({
        payment,
        projectName: project.name,
        customerName: customer ? customer.name : '고객 미지정',
      });
    });
  });

  area.querySelectorAll('[data-refund-id]').forEach((btn) => {
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      const paymentId = btn.getAttribute('data-refund-id');
      const payment = sorted.find((p) => p.id === paymentId);
      openConfirmDialog({
        title: '환불 처리',
        message: `'${payment.name}' ${formatCurrency(payment.amount)}을 환불 처리할까요?\n환불 처리한 회차는 매출·미수금 집계에서 제외되며 되돌릴 수 없습니다.`,
        confirmLabel: '환불 처리',
        onConfirm: () => {
          updatePayment(paymentId, { isRefunded: true, refundedAt: getTodayDateString() });
        },
      });
    });
  });
}

function renderPaymentRow(payment, today) {
  const status = getPaymentStatus(payment, today);
  const overdueDays = getOverdueDays(payment, today);
  const badge = renderStatusBadge(status, overdueDays);
  const isOverdue = status === PAYMENT_STATUS.OVERDUE;
  const canRefund = status === PAYMENT_STATUS.PAID;

  return `
    <div class="payment-row" data-edit-payment="${payment.id}">
      <span class="payment-row__checkbox">
        <input
          type="checkbox"
          data-toggle-paid="${payment.id}"
          aria-label="입금 완료"
          ${payment.isPaid ? 'checked' : ''}
          ${payment.isRefunded ? 'disabled' : ''}
        />
      </span>
      <span class="list-item__body">
        <span class="list-item__title">${escapeHtml(payment.name)}</span>
        <span class="list-item__sub">예정일 ${formatDateForDisplay(payment.dueDate)}</span>
      </span>
      <span class="payment-row__right">
        <span class="list-item__amount">${formatCurrency(payment.amount)}</span>
        ${badge}
      </span>
      ${isOverdue ? `
        <span class="schedule-row__actions">
          <button type="button" class="btn-reminder" data-reminder-id="${payment.id}">${icons.message()} 메시지 만들기</button>
        </span>` : ''}
      ${canRefund ? `
        <span class="schedule-row__actions">
          <button type="button" class="btn-danger btn-danger--inline" data-refund-id="${payment.id}">환불 처리</button>
        </span>` : ''}
    </div>`;
}

function renderStatusBadge(status, overdueDays) {
  if (status === PAYMENT_STATUS.REFUNDED) return `<span class="badge badge--neutral">환불됨</span>`;
  if (status === PAYMENT_STATUS.PAID) return `<span class="badge badge--success">입금완료</span>`;
  if (status === PAYMENT_STATUS.OVERDUE) return `<span class="badge badge--danger">연체 ${overdueDays}일</span>`;
  return `<span class="badge badge--neutral">예정</span>`;
}
