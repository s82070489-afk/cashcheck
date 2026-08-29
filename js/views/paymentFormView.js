// 결제 일정(회차) 등록/수정 모달 폼 렌더링과 제출 처리를 담당한다.
// #modal-root에 오버레이를 그려 넣는 방식이라, 상위 화면이 상태 변경으로 다시 그려져도 영향을 받지 않는다.

import { createPayment, validatePayment } from '../models/payment.js';
import { addPayment, updatePayment } from '../state/store.js';
import { escapeHtml } from '../utils/sanitize.js';
import { icons } from '../utils/icons.js';

export function openPaymentForm({ projectId, payment = null }) {
  const modalRoot = document.getElementById('modal-root');
  const isEdit = Boolean(payment);

  modalRoot.innerHTML = `
    <div class="modal-overlay" id="paymentModalOverlay">
      <div class="modal-sheet">
        <div class="modal-header">
          <h2>${isEdit ? '결제 회차 수정' : '결제 회차 추가'}</h2>
          <button type="button" class="icon-button" id="paymentModalClose" aria-label="닫기">${icons.close()}</button>
        </div>
        <form id="paymentForm" novalidate>
          <div class="form-field">
            <label for="paymentName">회차명</label>
            <input type="text" id="paymentName" placeholder="예: 선금, 중도금, 잔금" value="${escapeHtml(payment ? payment.name : '')}" />
          </div>
          <div class="form-field">
            <label for="paymentAmount">금액</label>
            <input type="number" id="paymentAmount" min="0" step="1" placeholder="0" value="${payment ? payment.amount : ''}" />
          </div>
          <div class="form-field">
            <label for="paymentDueDate">예정일</label>
            <input type="date" id="paymentDueDate" value="${payment ? payment.dueDate : ''}" />
          </div>
          <p class="form-error" id="paymentFormError" hidden></p>
          <button type="submit" class="btn-primary">${isEdit ? '수정 완료' : '추가하기'}</button>
        </form>
      </div>
    </div>`;

  const close = () => {
    modalRoot.innerHTML = '';
  };

  document.getElementById('paymentModalClose').addEventListener('click', close);
  document.getElementById('paymentModalOverlay').addEventListener('click', (event) => {
    if (event.target.id === 'paymentModalOverlay') close();
  });

  document.getElementById('paymentForm').addEventListener('submit', (event) => {
    event.preventDefault();

    const name = document.getElementById('paymentName').value;
    const amount = document.getElementById('paymentAmount').value;
    const dueDate = document.getElementById('paymentDueDate').value;

    const errors = validatePayment({ name, amount, dueDate });
    const errorEl = document.getElementById('paymentFormError');
    if (errors.length > 0) {
      errorEl.textContent = errors[0];
      errorEl.hidden = false;
      return;
    }

    if (isEdit) {
      updatePayment(payment.id, { name: name.trim(), amount: Number(amount), dueDate });
    } else {
      addPayment(createPayment({ projectId, name, amount, dueDate }));
    }
    close();
  });
}
