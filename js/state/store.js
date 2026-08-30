// 앱 전역 상태를 보관하는 단순 pub-sub 스토어.
// 상태를 변경하는 함수는 항상 localStorage에 즉시 반영(persist)한 뒤 구독자에게 알린다(notify).
// 뷰는 이 파일의 함수를 통해서만 상태를 읽고 바꾼다 (storage.js를 직접 import하지 않는다).

import { loadData, saveData } from './storage.js';

let state = loadData();
const listeners = new Set();

function notify() {
  listeners.forEach((listener) => listener(state));
}

function persistAndNotify() {
  saveData(state);
  notify();
}

export function getState() {
  return state;
}

/** @param {(state: object) => void} listener @returns {() => void} 구독 해제 함수 */
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function addCustomer(customer) {
  state = { ...state, customers: [...state.customers, customer] };
  persistAndNotify();
}

export function updateCustomer(customerId, patch) {
  state = {
    ...state,
    customers: state.customers.map((customer) =>
      customer.id === customerId ? { ...customer, ...patch } : customer
    ),
  };
  persistAndNotify();
}

export function addProject(project) {
  state = { ...state, projects: [...state.projects, project] };
  persistAndNotify();
}

export function updateProject(projectId, patch) {
  state = {
    ...state,
    projects: state.projects.map((project) =>
      project.id === projectId ? { ...project, ...patch } : project
    ),
  };
  persistAndNotify();
}

// 프로젝트 삭제 시 해당 프로젝트에 속한 결제 회차도 함께 정리한다 (고아 데이터 방지).
export function deleteProject(projectId) {
  state = {
    ...state,
    projects: state.projects.filter((project) => project.id !== projectId),
    payments: state.payments.filter((payment) => payment.projectId !== projectId),
  };
  persistAndNotify();
}

export function addPayment(payment) {
  state = { ...state, payments: [...state.payments, payment] };
  persistAndNotify();
}

export function updatePayment(paymentId, patch) {
  state = {
    ...state,
    payments: state.payments.map((payment) =>
      payment.id === paymentId ? { ...payment, ...patch } : payment
    ),
  };
  persistAndNotify();
}

// JSON 불러오기(복원) 시 전체 상태를 통째로 교체한다.
export function replaceState(newData) {
  state = newData;
  persistAndNotify();
}
