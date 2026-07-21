// 1 реальна хвилина = 1 день у світі Черв'яків
// 30 днів = 1 місяць, 12 місяців = 1 рік

const START_EPOCH = new Date("2026-01-01T00:00:00Z").getTime();

const MONTH_NAMES = [
  "Гумусень", "Червоверсень", "Грунтопад", "Рихлолист",
  "Снігонір", "Морозороль", "Калюжник", "Пролісок",
  "Травоний", "Червечервень", "Жнивогрунт", "Серпонорість"
];

export function getWormGameTime() {
  const now = new Date().getTime();
  const elapsedMinutes = Math.floor((now - START_EPOCH) / (1000 * 60));

  const totalDays = elapsedMinutes + 1;
  const year = Math.floor((totalDays - 1) / (30 * 12)) + 1;
  const dayOfYear = (totalDays - 1) % (30 * 12);
  const monthIndex = Math.floor(dayOfYear / 30);
  const day = (dayOfYear % 30) + 1;

  // Час всередині дня (від 00:00 до 23:59 за 60 секунд)
  const secondsInCurrentMinute = new Date().getSeconds();
  const hour = Math.floor((secondsInCurrentMinute / 60) * 24);
  const minute = Math.floor(((secondsInCurrentMinute / 60) * 24 % 1) * 60);

  const formattedHour = hour.toString().padStart(2, "0");
  const formattedMinute = minute.toString().padStart(2, "0");
  const monthName = MONTH_NAMES[monthIndex % 12];

  return {
    year,
    month: monthIndex + 1,
    monthName,
    day,
    hour: formattedHour,
    minute: formattedMinute,
    formattedString: `⏳ ${day} ${monthName}, ${year} рік (${formattedHour}:${formattedMinute})`
  };
}
