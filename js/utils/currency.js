// 금액을 원화(₩) 표기 + 천단위 콤마로 포맷하는 유틸.

export function formatCurrency(amount) {
  const numeric = Number(amount) || 0;
  return `₩${Math.round(numeric).toLocaleString('ko-KR')}`;
}

export function formatPercent(ratio) {
  const numeric = Number.isFinite(ratio) ? ratio : 0;
  return `${Math.round(numeric * 100)}%`;
}
