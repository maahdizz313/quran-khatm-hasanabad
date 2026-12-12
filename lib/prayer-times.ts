// محاسبه دقیق نجومی اوقات شرعی (شیعه - مؤسسه ژئوفیزیک دانشگاه تهران) - کاملاً آفلاین

export type CityCoords = {
  id: string;
  name: string;
  lat: number;
  lng: number;
};

export const IRAN_CITIES: CityCoords[] = [
  { id: "hasanabad", name: "حسن‌آباد خالصه / اسلامشهر", lat: 35.5446, lng: 51.2353 },
  { id: "tehran", name: "تهران", lat: 35.6892, lng: 51.3890 },
  { id: "qom", name: "قم مقدسه", lat: 34.6416, lng: 50.8746 },
  { id: "mashhad", name: "مشهد مقدس", lat: 36.2605, lng: 59.6168 },
  { id: "isfahan", name: "اصفهان", lat: 32.6546, lng: 51.6680 },
  { id: "shiraz", name: "شیراز", lat: 29.5918, lng: 52.5837 },
  { id: "tabriz", name: "تبریز", lat: 38.0962, lng: 46.2738 },
  { id: "karbala", name: "کربلای معلی", lat: 32.6160, lng: 44.0249 },
];

export type DailyPrayerTimes = {
  fajr: string;
  sunrise: string;
  dhuhr: string;
  sunset: string;
  maghrib: string;
  midnight: string;
  nextPrayerName: string;
  nextPrayerTime: string;
  remainingText: string;
};

const dtr = (d: number) => (d * Math.PI) / 180.0;
const rtd = (r: number) => (r * 180.0) / Math.PI;
const fixAngle = (a: number) => a - 360.0 * Math.floor(a / 360.0);
const fixHour = (a: number) => a - 24.0 * Math.floor(a / 24.0);

function getIranTimeZoneOffset(date: Date): number {
  // ایران در حال حاضر در تمام طول سال UTC+3:30 است
  void date;
  return 3.5;
}

function julianDate(year: number, month: number, day: number): number {
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { decl: number; eqTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * Math.sin(dtr(g)) + 0.020 * Math.sin(dtr(2 * g)));
  const e = 23.439 - 0.00000036 * D;
  const RA = rtd(Math.atan2(Math.cos(dtr(e)) * Math.sin(dtr(L)), Math.cos(dtr(L)))) / 15.0;
  const eqTime = q / 15.0 - fixHour(RA);
  const decl = rtd(Math.asin(Math.sin(dtr(e)) * Math.sin(dtr(L))));
  return { decl, eqTime };
}

function computeHourAngle(lat: number, decl: number, angle: number): number {
  const term =
    (-Math.sin(dtr(angle)) - Math.sin(dtr(lat)) * Math.sin(dtr(decl))) /
    (Math.cos(dtr(lat)) * Math.cos(dtr(decl)));
  const clamped = Math.max(-1, Math.min(1, term));
  return rtd(Math.acos(clamped)) / 15.0;
}

function formatHours(hours: number): string {
  const totalMinutes = Math.round(fixHour(hours) * 60);
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function calculatePrayerTimes(now: Date, city: CityCoords): DailyPrayerTimes {
  const tz = getIranTimeZoneOffset(now);
  const jd = julianDate(now.getFullYear(), now.getMonth() + 1, now.getDate()) - city.lng / 360.0;

  // پارامترهای دقیق مؤسسه ژئوفیزیک دانشگاه تهران: فجر 17.7 درجه، مغرب 4.5 درجه
  const spMid = sunPosition(jd + 0.5);
  const dhuhr = fixHour(12 + tz - city.lng / 15.0 - spMid.eqTime);

  const spFajr = sunPosition(jd + 0.2);
  const fajr = dhuhr - computeHourAngle(city.lat, spFajr.decl, 17.7);

  const spSunrise = sunPosition(jd + 0.25);
  const sunrise = dhuhr - computeHourAngle(city.lat, spSunrise.decl, 0.833);

  const spSunset = sunPosition(jd + 0.75);
  const sunset = dhuhr + computeHourAngle(city.lat, spSunset.decl, 0.833);

  const spMaghrib = sunPosition(jd + 0.78);
  const maghrib = dhuhr + computeHourAngle(city.lat, spMaghrib.decl, 4.5);

  // نیمه شب شرعی شیعه: میانه غروب آفتاب تا اذان صبح روز بعد
  const nightDuration = fixHour(fajr + 24 - sunset);
  const midnight = fixHour(sunset + nightDuration / 2);

  const schedule = [
    { name: "اذان صبح", time: fixHour(fajr) },
    { name: "طلوع آفتاب", time: fixHour(sunrise) },
    { name: "اذان ظهر", time: fixHour(dhuhr) },
    { name: "غروب آفتاب", time: fixHour(sunset) },
    { name: "اذان مغرب", time: fixHour(maghrib) },
  ];

  const currentHours = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
  let nextItem = schedule.find((s) => s.time > currentHours);
  let diffHours = 0;

  if (nextItem) {
    diffHours = nextItem.time - currentHours;
  } else {
    nextItem = schedule[0];
    diffHours = nextItem.time + 24 - currentHours;
  }

  const remH = Math.floor(diffHours);
  const remM = Math.max(1, Math.round((diffHours - remH) * 60));
  const remainingText =
    remH > 0 ? `${remH} ساعت و ${remM} دقیقه مانده` : `${remM} دقیقه مانده`;

  return {
    fajr: formatHours(fajr),
    sunrise: formatHours(sunrise),
    dhuhr: formatHours(dhuhr),
    sunset: formatHours(sunset),
    maghrib: formatHours(maghrib),
    midnight: formatHours(midnight),
    nextPrayerName: nextItem.name,
    nextPrayerTime: formatHours(nextItem.time),
    remainingText,
  };
}
