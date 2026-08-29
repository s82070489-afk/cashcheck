// 날짜 포맷/계산 유틸. 모든 날짜는 'YYYY-MM-DD' 형태의 로컬 날짜 문자열로 다룬다.
// (ISO 문자열을 new Date()로 직접 파싱하면 UTC 기준으로 해석되어 시간대에 따라 날짜가
//  하루 밀리는 문제가 생길 수 있으므로, 이 파일의 함수들을 통해서만 날짜를 다룬다.)

export function toDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString() {
  return toDateString(new Date());
}

// 'YYYY-MM-DD' 문자열을 로컬 자정 기준 Date 객체로 변환한다.
export function parseDateString(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// dateStringA - dateStringB 를 일(day) 단위로 반환한다. (A가 미래면 양수)
export function diffInDays(dateStringA, dateStringB) {
  const a = parseDateString(dateStringA);
  const b = parseDateString(dateStringB);
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((a.getTime() - b.getTime()) / msPerDay);
}

export function formatDateForDisplay(dateString) {
  if (!dateString) return '-';
  const [year, month, day] = dateString.split('-');
  return `${year}.${month}.${day}`;
}

export function isSameMonth(dateString, referenceDate = new Date()) {
  const d = parseDateString(dateString);
  return d.getFullYear() === referenceDate.getFullYear() && d.getMonth() === referenceDate.getMonth();
}

// 해당 주의 월요일(자정)을 반환한다.
export function getStartOfWeek(date = new Date()) {
  const day = date.getDay(); // 0(일)~6(토)
  const diff = day === 0 ? -6 : 1 - day;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + diff);
}

// 해당 주의 일요일(자정)을 반환한다.
export function getEndOfWeek(date = new Date()) {
  const monday = getStartOfWeek(date);
  return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
}
