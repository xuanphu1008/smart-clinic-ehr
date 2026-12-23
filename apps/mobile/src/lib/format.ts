export const givenName = (name: string) => name.trim().split(/\s+/).pop() ?? '';

export const initial = (name: string) => givenName(name).charAt(0).toLocaleUpperCase('vi');

export const formatDate = (date: string) => date.split('-').reverse().join('/');

export const formatTime = (time: string) => time.slice(0, 5);

export const formatMoney = (amount: number) => `${String(amount).replace(/\B(?=(\d{3})+$)/g, '.')} đồng`;

export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

export function relativeDay(date: string, today: string) {
  const days = (Date.parse(date) - Date.parse(today)) / 86_400_000;
  return days === 0 ? 'Hôm nay' : days === 1 ? 'Ngày mai' : '';
}

export function ageLabel(dateOfBirth: string, today: string) {
  const years = Number(today.slice(0, 4)) - Number(dateOfBirth.slice(0, 4)) - (today.slice(5) < dateOfBirth.slice(5) ? 1 : 0);
  return years < 1 ? 'Dưới 1 tuổi' : `${years} tuổi`;
}
