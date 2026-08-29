// 연체 결제 건에 대한 입금 독촉 메시지 미리보기/복사 모달.
// 생성형 AI·서버 호출 없이 문자열 템플릿 조합으로만 문구를 만든다 (services/reminderMessageService.js).
// #modal-root에 오버레이를 그려 넣는 방식이라, 상위 화면이 상태 변경으로 다시 그려져도 영향을 받지 않는다.

import { getOverdueDays } from '../models/payment.js';
import { buildReminderMessage, getDefaultTone, TONE_ORDER, TONE_LABEL } from '../services/reminderMessageService.js';
import { getTodayDateString } from '../utils/date.js';
import { escapeHtml } from '../utils/sanitize.js';
import { showToast } from '../utils/toast.js';
import { icons } from '../utils/icons.js';

/**
 * @param {{ payment: object, projectName: string, customerName: string }} params
 * payment는 최소 { id, name, amount, dueDate } 를 포함해야 한다.
 */
export function openReminderMessageModal({ payment, projectName, customerName }) {
  const modalRoot = document.getElementById('modal-root');
  const today = getTodayDateString();
  const overdueDays = getOverdueDays(payment, today);
  let currentTone = getDefaultTone(overdueDays);

  modalRoot.innerHTML = `
    <div class="modal-overlay" id="reminderModalOverlay">
      <div class="modal-sheet">
        <div class="modal-header">
          <h2>입금 독촉 메시지</h2>
          <button type="button" class="icon-button" id="reminderModalClose" aria-label="닫기">${icons.close()}</button>
        </div>

        <div class="reminder-summary">
          <p class="reminder-summary__row"><span>고객</span><span class="reminder-summary__value">${escapeHtml(customerName)}</span></p>
          <p class="reminder-summary__row"><span>프로젝트</span><span class="reminder-summary__value">${escapeHtml(projectName)}</span></p>
          <p class="reminder-summary__row"><span>항목</span><span class="reminder-summary__value">${escapeHtml(payment.name)}</span></p>
          <p class="reminder-summary__row"><span>연체</span><span class="reminder-summary__value reminder-summary__value--danger">${overdueDays}일 경과</span></p>
        </div>

        <div class="tabs" id="reminderToneTabs">
          ${TONE_ORDER.map(
            (tone) =>
              `<button type="button" class="tabs__item ${tone === currentTone ? 'is-active' : ''}" data-tone="${tone}">${escapeHtml(TONE_LABEL[tone])}</button>`
          ).join('')}
        </div>

        <textarea id="reminderMessageText" class="reminder-textarea" rows="7" aria-label="독촉 메시지 미리보기"></textarea>

        <button type="button" class="btn-primary" id="reminderCopyBtn">${icons.copy()} 복사하기</button>
      </div>
    </div>`;

  const close = () => {
    modalRoot.innerHTML = '';
  };

  const textarea = document.getElementById('reminderMessageText');
  const toneTabs = document.getElementById('reminderToneTabs');

  const applyTone = (tone) => {
    currentTone = tone;
    textarea.value = buildReminderMessage({
      tone,
      customerName,
      projectName,
      paymentName: payment.name,
      amount: payment.amount,
      dueDate: payment.dueDate,
      overdueDays,
    });
    toneTabs.querySelectorAll('.tabs__item').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-tone') === tone);
    });
  };

  applyTone(currentTone);

  document.getElementById('reminderModalClose').addEventListener('click', close);
  document.getElementById('reminderModalOverlay').addEventListener('click', (event) => {
    if (event.target.id === 'reminderModalOverlay') close();
  });

  toneTabs.querySelectorAll('.tabs__item').forEach((btn) => {
    btn.addEventListener('click', () => applyTone(btn.getAttribute('data-tone')));
  });

  document.getElementById('reminderCopyBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(textarea.value);
      showToast('복사되었습니다');
    } catch {
      // 클립보드 권한이 없는 환경 등: 직접 복사할 수 있도록 텍스트만 선택해준다.
      textarea.select();
      showToast('복사에 실패했어요. 텍스트를 선택해 직접 복사해주세요.');
    }
  });
}
