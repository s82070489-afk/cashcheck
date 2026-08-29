// 화면 하단에 잠깐 나타났다 사라지는 짧은 피드백 토스트. 서버/네트워크 없이 순수 DOM으로 동작한다.

const TOAST_ID = 'toast';
const VISIBLE_MS = 1800;

let hideTimer = null;

export function showToast(message) {
  let el = document.getElementById(TOAST_ID);
  if (!el) {
    el = document.createElement('div');
    el.id = TOAST_ID;
    el.className = 'toast';
    document.body.appendChild(el);
  }

  el.textContent = message;
  el.classList.add('is-visible');

  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    el.classList.remove('is-visible');
  }, VISIBLE_MS);
}
