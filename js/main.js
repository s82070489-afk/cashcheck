// 앱 진입점 — 초기화, 해시 기반 라우팅(화면 전환), 상단 미니멀 헤더(로고+텍스트 네비게이션) 렌더링을 담당한다.

import { subscribe } from './state/store.js';
import { renderDashboardView } from './views/dashboardView.js';
import { renderProjectListView } from './views/projectListView.js';
import { renderProjectDetailView } from './views/projectDetailView.js';
import { renderCustomerListView } from './views/customerListView.js';
import { renderCustomerDetailView } from './views/customerDetailView.js';
import { renderGraphView } from './views/graphView.js';
import { renderSettingsView } from './views/settingsView.js';
import { icons, logoWalletIcon } from './utils/icons.js';
import { escapeHtml } from './utils/sanitize.js';

const topNavEl = document.getElementById('topNav');
const topBarEl = document.getElementById('topBar');
const viewRootEl = document.getElementById('viewRoot');

const TABS = [
  { key: 'dashboard', label: '홈', path: '#/dashboard' },
  { key: 'projects', label: '프로젝트', path: '#/projects' },
  { key: 'customers', label: '고객', path: '#/customers' },
  { key: 'graph', label: '그래프', path: '#/graph' },
  { key: 'settings', label: '설정', path: '#/settings' },
];

// 상세 화면(프로젝트/고객)의 activeKey·뒤로가기 대상은 각각 목록 화면으로 매핑한다.
const DETAIL_TO_LIST = { projectDetail: 'projects', customerDetail: 'customers' };

const TOP_BAR_CONFIG = {
  dashboard: { title: 'CashCheck', showBack: false },
  projects: { title: '프로젝트', showBack: false },
  projectDetail: { title: '프로젝트 상세', showBack: true, backPath: '#/projects' },
  customers: { title: '고객', showBack: false },
  customerDetail: { title: '고객 상세', showBack: true, backPath: '#/customers' },
  graph: { title: '그래프', showBack: false },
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
  if (segments[0] === 'customers' && segments[1]) {
    return { name: 'customerDetail', customerId: segments[1] };
  }
  if (segments[0] === 'customers') return { name: 'customers' };
  if (segments[0] === 'graph') return { name: 'graph' };
  if (segments[0] === 'settings') return { name: 'settings' };
  return { name: 'dashboard' };
}

function navigate(path) {
  location.hash = path;
}

function renderTopNav(route) {
  const activeKey = DETAIL_TO_LIST[route.name] ?? route.name;

  topNavEl.innerHTML = `
    <span class="top-nav__brand">${logoWalletIcon()}CashCheck</span>
    <nav class="top-nav__links">
      ${TABS.map((tab) => {
        const isActive = tab.key === activeKey;
        return `<button type="button" class="top-nav__link ${isActive ? 'is-active' : ''}" data-path="${tab.path}">${escapeHtml(tab.label)}</button>`;
      }).join('')}
    </nav>
  `;

  topNavEl.querySelectorAll('.top-nav__link').forEach((btn) => {
    const path = btn.getAttribute('data-path');
    btn.addEventListener('click', () => navigate(path));
  });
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
    document.getElementById('topBarBack').addEventListener('click', () => navigate(config.backPath ?? '#/dashboard'));
  }
}

function renderView(route) {
  viewRootEl.innerHTML = '';
  if (route.name === 'projects') {
    renderProjectListView(viewRootEl, { navigate });
  } else if (route.name === 'projectDetail') {
    renderProjectDetailView(viewRootEl, { projectId: route.projectId, subTab: route.subTab, navigate });
  } else if (route.name === 'customers') {
    renderCustomerListView(viewRootEl, { navigate });
  } else if (route.name === 'customerDetail') {
    renderCustomerDetailView(viewRootEl, { customerId: route.customerId, navigate });
  } else if (route.name === 'graph') {
    renderGraphView(viewRootEl);
  } else if (route.name === 'settings') {
    renderSettingsView(viewRootEl, { navigate });
  } else {
    renderDashboardView(viewRootEl, { navigate });
  }
}

function renderAll() {
  const route = parseRoute();
  renderTopNav(route);
  renderTopBar(route);
  renderView(route);
}

window.addEventListener('hashchange', renderAll);
subscribe(renderAll);
renderAll();
