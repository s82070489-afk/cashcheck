// 로컬 전용 고유 ID 생성 유틸. 서버 없이 브라우저 안에서만 충돌 없이 동작하면 충분하다.

export function generateId(prefix = 'id') {
  const timePart = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${timePart}${randomPart}`;
}
