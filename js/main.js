// 앱 진입점 — 초기화, 해시 기반 라우팅(화면 전환), 상단바/좌측 사이드바 렌더링을 담당한다.

import { subscribe } from './state/store.js';
import { renderDashboardView } from './views/dashboardView.js';
import { renderProjectListView } from './views/projectListView.js';
import { renderProjectDetailView } from './views/projectDetailView.js';
import { renderSettingsView } from './views/settingsView.js';
import { icons } from './utils/icons.js';
import { escapeHtml } from './utils/sanitize.js';

const topBarEl = document.getElementById('topBar');
const viewRootEl = document.getElementById('viewRoot');
const sidebarEl = document.getElementById('sidebar');

const TABS = [
  { key: 'dashboard', label: '홈', icon: icons.home, path: '#/dashboard' },
  { key: 'projects', label: '프로젝트', icon: icons.folder, path: '#/projects' },
  { key: 'settings', label: '설정', icon: icons.settings, path: '#/settings' },
];

const TOP_BAR_CONFIG = {
  dashboard: { title: 'CashCheck', showBack: false },
  projects: { title: '프로젝트', showBack: false },
  projectDetail: { title: '프로젝트 상세', showBack: true },
  settings: { title: '설정', showBack: false },
};

function parseRoute() {
  const hash = location.hash.replace(/^#\/?/, '');
  const segments = hash.split('/').filter(Boolean);

  if (segments[0] === 'projects' && segments[1]) {
    const subTab = segments[2] === 'payments' ? 'payments' : 'overview';
    return { name: 'projectDetail', projectId: segments[1], subTab };
  }
  if (segments[0] === 'projects') return { name: 'projects' };
  if (segments[0] === 'settings') return { name: 'settings' };
  return { name: 'dashboard' };
}

function navigate(path) {
  location.hash = path;
}

function renderTopBar(route) {
  const config = TOP_BAR_CONFIG[route.name] ?? TOP_BAR_CONFIG.dashboard;

  topBarEl.innerHTML = `
    <button type="button" class="top-bar__back" id="topBarBack" aria-label="뒤로가기" ${config.showBack ? '' : 'hidden'}>
      ${icons.back()}
    </button>
    <h1 class="top-bar__title">${escapeHtml(config.title)}</h1>
  `;

  if (config.showBack) {
    document.getElementById('topBarBack').addEventListener('click', () => navigate('#/projects'));
  }
}

function renderSidebar(route) {
  const activeKey = route.name === 'projectDetail' ? 'projects' : route.name;

  sidebarEl.innerHTML = `
    <div class="sidebar__brand">
      <span class="sidebar__brand-name">CashCheck</span>
    </div>
    <nav class="sidebar__nav">
      ${TABS.map((tab) => {
        const isActive = tab.key === activeKey;
        return `
          <button type="button" class="sidebar__nav-item ${isActive ? 'is-active' : ''}" data-path="${tab.path}">
            <span class="sidebar__nav-icon">${tab.icon()}</span>
            <span class="sidebar__nav-label">${escapeHtml(tab.label)}</span>
          </button>`;
      }).join('')}
    </nav>
    <div class="sidebar__trust trust-note">
      <span class="trust-note__icon">${icons.lock()}</span>
      <p class="trust-note__text">이 앱은 별도 가입이나 서버 없이, 이 브라우저에만 데이터를 저장합니다.</p>
    </div>
  `;

  sidebarEl.querySelectorAll('.sidebar__nav-item').forEach((btn) => {
    const path = btn.getAttribute('data-path');
    btn.addEventListener('click', () => navigate(path));
  });
}

function renderView(route) {
  viewRootEl.innerHTML = '';
  if (route.name === 'projects') {
    renderProjectListView(viewRootEl, { navigate });
  } else if (route.name === 'projectDetail') {
    renderProjectDetailView(viewRootEl, { projectId: route.projectId, subTab: route.subTab, navigate });
  } else if (route.name === 'settings') {
    renderSettingsView(viewRootEl, { navigate });
  } else {
    renderDashboardView(viewRootEl, { navigate });
  }
}

function renderAll() {
  const route = parseRoute();
  renderTopBar(route);
  renderSidebar(route);
  renderView(route);
}

window.addEventListener('hashchange', renderAll);
subscribe(renderAll);
renderAll();
