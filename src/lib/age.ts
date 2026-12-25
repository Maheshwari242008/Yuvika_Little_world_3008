export function ageFromBirthday(isoDate: string, now = new Date()) {
  const birth = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(birth.getTime()) || birth > now) return null;
  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  let days = now.getDate() - birth.getDate();
  if (days < 0) { months--; const previousMonthDays = new Date(now.getFullYear(), now.getMonth(), 0).getDate(); days += previousMonthDays; }
  if (months < 0) { years--; months += 12; }
  return { years, months, days };
}
