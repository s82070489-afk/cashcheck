// 프로젝트 태그 칩 입력 위젯 — Enter 또는 콤마(,)로 추가, X로 개별 삭제, 중복은 자동 무시, 최대 개수 제한.
// 프로젝트 등록 모달과 상세 개요 탭 수정 폼에서 공통으로 사용한다.

import { normalizeTags, MAX_TAGS_PER_PROJECT } from '../models/project.js';
import { escapeHtml } from '../utils/sanitize.js';
import { icons } from '../utils/icons.js';

/**
 * @param {HTMLElement} container 위젯을 그려 넣을 빈 컨테이너
 * @param {string[]} initialTags
 * @returns {{ getTags: () => string[] }}
 */
export function createTagInput(container, initialTags = []) {
  let tags = normalizeTags(initialTags);
  let isFirstRender = true;

  function render() {
    const atLimit = tags.length >= MAX_TAGS_PER_PROJECT;

    container.innerHTML = `
      <div class="tag-input">
        <div class="tag-input__chips">
          ${tags
            .map(
              (tag, index) => `
            <span class="tag-chip">
              ${escapeHtml(tag)}
              <button type="button" class="tag-chip__remove" data-index="${index}" aria-label="${escapeHtml(tag)} 태그 삭제">${icons.close()}</button>
            </span>`
            )
            .join('')}
        </div>
        <input
          type="text"
          class="tag-input__field"
          id="tagInputField"
          placeholder="${atLimit ? `최대 ${MAX_TAGS_PER_PROJECT}개까지 추가할 수 있어요` : '태그 입력 후 Enter 또는 콤마(,)'}"
          ${atLimit ? 'disabled' : ''}
        />
      </div>`;

    container.querySelectorAll('.tag-chip__remove').forEach((btn) => {
      btn.addEventListener('click', () => {
        tags.splice(Number(btn.getAttribute('data-index')), 1);
        render();
      });
    });

    const field = document.getElementById('tagInputField');
    if (field) {
      field.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ',') {
          event.preventDefault();
          commit(field.value);
        } else if (event.key === 'Backspace' && field.value === '' && tags.length > 0) {
          tags.pop();
          render();
        }
      });
      field.addEventListener('blur', () => {
        if (field.value.trim()) commit(field.value);
      });
      if (!isFirstRender) field.focus();
    }

    isFirstRender = false;
  }

  function commit(rawValue) {
    const value = rawValue.trim();
    if (!value) return;
    tags = normalizeTags([...tags, value]);
    render();
  }

  render();

  return {
    getTags: () => [...tags],
  };
}
