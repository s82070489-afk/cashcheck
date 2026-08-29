// 설정 화면 — JSON 데이터 내보내기/불러오기(백업/복원) 기능을 제공한다.
// 서버 전송 없이 브라우저 안에서 파일 다운로드/업로드만으로 동작한다 (완전 오프라인).

import { getState, replaceState } from '../state/store.js';
import { exportDataAsJson, parseImportedJson } from '../state/storage.js';
import { icons } from '../utils/icons.js';

export function renderSettingsView(container) {
  container.innerHTML = `
    <div class="trust-note">
      <span class="trust-note__icon">${icons.download()}</span>
      <p class="trust-note__text">서버가 없기 때문에, 아래 JSON 내보내기가 데이터를 지킬 수 있는 유일한 백업 수단이에요. 주기적으로 내보내 두는 걸 권장해요.</p>
    </div>

    <section class="card">
      <h2 class="section-title">데이터 내보내기</h2>
      <p class="field-hint">모든 고객·프로젝트·결제 데이터를 JSON 파일로 저장합니다.</p>
      <button type="button" class="btn-primary" id="exportBtn">${icons.download()} JSON으로 내보내기</button>
    </section>

    <section class="card">
      <h2 class="section-title">데이터 불러오기</h2>
      <p class="field-hint">내보낸 JSON 파일을 불러와 데이터를 복원합니다. 현재 데이터는 덮어써집니다.</p>
      <input type="file" id="importInput" accept="application/json" hidden />
      <button type="button" class="btn-secondary" id="importBtn">${icons.upload()} JSON 불러오기</button>
      <p class="form-error" id="importError" hidden></p>
    </section>

    <section class="card">
      <h2 class="section-title">이 앱에 대해</h2>
      <p class="field-hint">CashCheck는 서버·DB 없이 이 브라우저의 localStorage에만 데이터를 저장합니다. 다른 기기·브라우저와는 동기화되지 않으니, 주기적으로 JSON 내보내기로 백업해두세요.</p>
    </section>
  `;

  document.getElementById('exportBtn').addEventListener('click', handleExport);
  document.getElementById('importBtn').addEventListener('click', () => {
    document.getElementById('importInput').click();
  });
  document.getElementById('importInput').addEventListener('change', handleImport);
}

function handleExport() {
  const json = exportDataAsJson(getState());
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `cashcheck-backup-${today}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function handleImport(event) {
  const file = event.target.files[0];
  const errorEl = document.getElementById('importError');
  errorEl.hidden = true;
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = parseImportedJson(reader.result);
      replaceState(data);
      window.alert('데이터를 불러왔습니다.');
    } catch (error) {
      errorEl.textContent = `불러오기 실패: ${error.message}`;
      errorEl.hidden = false;
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file);
}
