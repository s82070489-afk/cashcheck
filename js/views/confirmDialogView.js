// 브라우저 네이티브 confirm()에 의존하지 않는 인앱 확인 모달.
// 일부 브라우저/임베디드 웹뷰·자동화 환경에서는 window.confirm()이 억제되어 항상 false를
// 반환한다 (실제로 이 프로젝트의 프리뷰 환경에서 확인됨) — 그러면 "확인" 분기가 아예 실행되지
// 않아 삭제 같은 동작이 아무 반응 없이 조용히 무시된다. 되돌릴 수 없는 동작의 확인 절차는
// 반드시 이 모달을 통해서만 구현한다.

import { escapeHtml } from '../utils/sanitize.js';
import { icons } from '../utils/icons.js';

/**
 * @param {{ title: string, message: string, confirmLabel?: string, cancelLabel?: string, onConfirm: () => void }} options
 */
export function openConfirmDialog({ title, message, confirmLabel = '확인', cancelLabel = '취소', onConfirm }) {
  const modalRoot = document.getElementById('modal-root');

  modalRoot.innerHTML = `
    <div class="modal-overlay" id="confirmDialogOverlay">
      <div class="modal-sheet confirm-dialog">
        <div class="modal-header">
          <h2>${escapeHtml(title)}</h2>
          <button type="button" class="icon-button" id="confirmDialogClose" aria-label="닫기">${icons.close()}</button>
        </div>
        <p class="confirm-dialog__message">${escapeHtml(message)}</p>
        <div class="confirm-dialog__actions">
          <button type="button" class="btn-secondary" id="confirmDialogCancel">${escapeHtml(cancelLabel)}</button>
          <button type="button" class="btn-danger" id="confirmDialogConfirm">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    </div>`;

  const close = () => {
    modalRoot.innerHTML = '';
  };

  document.getElementById('confirmDialogClose').addEventListener('click', close);
  document.getElementById('confirmDialogCancel').addEventListener('click', close);
  document.getElementById('confirmDialogOverlay').addEventListener('click', (event) => {
    if (event.target.id === 'confirmDialogOverlay') close();
  });
  document.getElementById('confirmDialogConfirm').addEventListener('click', () => {
    close();
    onConfirm();
  });
}
