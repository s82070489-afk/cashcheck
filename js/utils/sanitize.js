// 사용자 입력 문자열을 화면에 그리기 전 escape하는 유틸.
// 이 앱의 뷰는 template literal로 HTML 문자열을 만들어 innerHTML에 삽입하는데,
// 그 안에 들어가는 사용자 입력값(고객명/프로젝트명/설명 등)은 반드시 이 함수를 거쳐야 한다.

const ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value) {
  const str = value == null ? '' : String(value);
  return str.replace(/[&<>"']/g, (char) => ESCAPE_MAP[char]);
}
