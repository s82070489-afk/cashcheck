// 금액을 원화(₩) 표기 + 천단위 콤마로 포맷하는 유틸.

export function formatCurrency(amount) {
  const numeric = Number(amount) || 0;
  return `₩${Math.round(numeric).toLocaleString('ko-KR')}`;
}

export function formatPercent(ratio) {
  const numeric = Number.isFinite(ratio) ? ratio : 0;
  return `${Math.round(numeric * 100)}%`;
}

// 독촉 메시지 등 문장 안에 자연스럽게 들어가는 "1,000,000원" 형태 (₩ 기호 없이).
export function formatWon(amount) {
  const numeric = Number(amount) || 0;
  return `${Math.round(numeric).toLocaleString('ko-KR')}원`;
}
