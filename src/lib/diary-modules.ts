export type ModuleId =
  | "before-the-year-begins"
  | "month-by-month"
  | "my-unfiltered-mind"
  | "my-little-universe"
  | "the-year-i-lived";

export interface DiaryModuleMeta {
  id: ModuleId;
  navLabel: string;
  chapterCode: string;
  title: string;
  subtitle: string;
  pageStart: number;
  pageEnd: number;
  status: "active" | "upcoming";
  upcomingSummary?: string;
  upcomingFeatures?: string[];
}

export const TOTAL_ACTIVE_PAGES = 42;
export const TOTAL_ROADMAP_PAGES = 42;

export const DIARY_MODULES: DiaryModuleMeta[] = [
  {
    id: "before-the-year-begins",
    navLabel: "Before the year begins",
    chapterCode: "01 · CHAPTER",
    title: "Before the Year Begins",
    subtitle: "My expectations, dreams and little promises.",
    pageStart: 1,
    pageEnd: 4,
    status: "active",
  },
  {
    id: "month-by-month",
    navLabel: "Month by Month",
    chapterCode: "02 · TIMELINE",
    title: "Month by Month",
    subtitle: "Your 2027 calendar moments, milestones & monthly reflections.",
    pageStart: 5,
    pageEnd: 28,
    status: "active",
  },
  {
    id: "my-unfiltered-mind",
    navLabel: "My Unfiltered Mind",
    chapterCode: "03 · CHAPTER",
    title: "My Unfiltered Mind",
    subtitle: "The things I don't always say out loud.",
    pageStart: 29,
    pageEnd: 32,
    status: "active",
  },
  {
    id: "my-little-universe",
    navLabel: "My Little Universe",
    chapterCode: "04 · CHAPTER",
    title: "My Little Universe",
    subtitle: "Everything I loved, enjoyed, collected and experienced.",
    pageStart: 33,
    pageEnd: 37,
    status: "active",
  },
  {
    id: "the-year-i-lived",
    navLabel: "The Year I Lived",
    chapterCode: "05 · CHAPTER",
    title: "The Year I Lived",
    subtitle: "Looking back at the person I became.",
    pageStart: 38,
    pageEnd: 42,
    status: "active",
  },
];

export const MONTHS_2027 = [
  { short: "JAN", name: "January", days: 31, themeQuote: "Fresh pages, quiet mornings." },
  { short: "FEB", name: "February", days: 28, themeQuote: "Little joys in short days." },
  { short: "MAR", name: "March", days: 31, themeQuote: "Warm light & steady pacing." },
  { short: "APR", name: "April", days: 30, themeQuote: "Golden afternoons & slow walks." },
  { short: "MAY", name: "May", days: 31, themeQuote: "Sun-soaked stories in bloom." },
  { short: "JUN", name: "June", days: 30, themeQuote: "Midyear pause & rain-scented tea." },
  { short: "JUL", name: "July", days: 31, themeQuote: "Deep breaths & bold plans." },
  { short: "AUG", name: "August", days: 31, themeQuote: "Unscripted laughs & long drives." },
  { short: "SEP", name: "September", days: 30, themeQuote: "Gentle resets & new notebooks." },
  { short: "OCT", name: "October", days: 31, themeQuote: "Festive sparks & warm evenings." },
  { short: "NOV", name: "November", days: 30, themeQuote: "Gratitude stacked page by page." },
  { short: "DEC", name: "December", days: 31, themeQuote: "Looking back with a soft smile." },
] as const;

export interface MonthThemeAssets {
  bgHex: string;
  labelImage: string;
  calendarBg: string;
  spreadBg: string;
}

export const MONTH_BY_MONTH_THEMES: MonthThemeAssets[] = [
  {
    bgHex: "#4E1B25",
    labelImage: "/assets/month-by-month/labels/january-label.png",
    calendarBg: "/assets/month-by-month/grids/calendar-grid-deep-burgundy.png",
    spreadBg: "/assets/month-by-month/spreads/spread-deep-burgundy-photo-dump.png",
  },
  {
    bgHex: "#2B3B63",
    labelImage: "/assets/month-by-month/labels/february-label.png",
    calendarBg: "/assets/month-by-month/grids/calendar-grid-blue.png",
    spreadBg: "/assets/month-by-month/spreads/spread-blue-photo-dump.png",
  },
  {
    bgHex: "#3E5649",
    labelImage: "/assets/month-by-month/labels/march-label.png",
    calendarBg: "/assets/month-by-month/grids/calendar-grid-sage.png",
    spreadBg: "/assets/month-by-month/spreads/spread-sage-photo-dump.png",
  },
  {
    bgHex: "#7A5908",
    labelImage: "/assets/month-by-month/labels/april-label.png",
    calendarBg: "/assets/month-by-month/grids/calendar-grid-featured-wide.png",
    spreadBg: "/assets/month-by-month/spreads/spread-moss-photo-dump.png",
  },
  {
    bgHex: "#442A69",
    labelImage: "/assets/month-by-month/labels/may-label.png",
    calendarBg: "/assets/month-by-month/grids/calendar-grid-purple.png",
    spreadBg: "/assets/month-by-month/spreads/spread-purple-photo-dump.png",
  },
  {
    bgHex: "#662E14",
    labelImage: "/assets/month-by-month/labels/june-label.png",
    calendarBg: "/assets/month-by-month/grids/calendar-grid-brown.png",
    spreadBg: "/assets/month-by-month/spreads/spread-brown-photo-dump.png",
  },
  {
    bgHex: "#721C4E",
    labelImage: "/assets/month-by-month/labels/july-label.png",
    calendarBg: "/assets/month-by-month/grids/calendar-grid-magenta.png",
    spreadBg: "/assets/month-by-month/spreads/spread-pink-photo-dump.png",
  },
  {
    bgHex: "#14505E",
    labelImage: "/assets/month-by-month/labels/august-label.png",
    calendarBg: "/assets/month-by-month/grids/calendar-grid-teal.png",
    spreadBg: "/assets/month-by-month/spreads/spread-teal-photo-dump.png",
  },
  {
    bgHex: "#782414",
    labelImage: "/assets/month-by-month/labels/september-label.png",
    calendarBg: "/assets/month-by-month/grids/calendar-grid-rust.png",
    spreadBg: "/assets/month-by-month/spreads/spread-rust-photo-dump.png",
  },
  {
    bgHex: "#4D551E",
    labelImage: "/assets/month-by-month/labels/october-label.png",
    calendarBg: "/assets/month-by-month/grids/calendar-grid-olive.png",
    spreadBg: "/assets/month-by-month/spreads/spread-olive-photo-dump.png",
  },
  {
    bgHex: "#6B1618",
    labelImage: "/assets/month-by-month/labels/november-label.png",
    calendarBg: "/assets/month-by-month/grids/calendar-grid-red.png",
    spreadBg: "/assets/month-by-month/spreads/spread-wine-photo-dump.png",
  },
  {
    bgHex: "#3B1E66",
    labelImage: "/assets/month-by-month/labels/december-label.png",
    calendarBg: "/assets/month-by-month/grids/calendar-grid-violet.png",
    spreadBg: "/assets/month-by-month/spreads/spread-violet-photo-dump.png",
  },
];

export function getModuleForPage(page: number): DiaryModuleMeta {
  const match = DIARY_MODULES.find(
    (m) => page >= m.pageStart && page <= m.pageEnd
  );
  return match ?? DIARY_MODULES[0];
}

export function getPageMeta(page: number): {
  page: number;
  module: DiaryModuleMeta;
  label: string;
  monthIndex?: number;
  monthHalf?: "calendar" | "reflection";
} {
  const clamped = Math.max(1, Math.min(TOTAL_ACTIVE_PAGES, page));
  const mod = getModuleForPage(clamped);

  if (clamped === 1) {
    return { page: 1, module: mod, label: "Cover · Ente '27" };
  }
  if (clamped === 2) {
    return { page: 2, module: mod, label: "Namma 2027 Era & Un Manasu Ena Soludhu" };
  }
  if (clamped === 3) {
    return { page: 3, module: mod, label: "Resolution Ena Bhaa & Oru Naal Sondhamaagum" };
  }
  if (clamped === 4) {
    return { page: 4, module: mod, label: "Oru Naal Oru Payanam & 11:11 Manifestation" };
  }

  if (clamped >= 29 && clamped <= 32) {
    const labels: Record<number, string> = {
      29: "My Unfiltered Things & Solla Nenachum",
      30: "Always on Repeat & Things That Give Me Tension",
      31: "What If Apdi Aagiduchuna & 2 AM Thoughts",
      32: "Delulu Is The Solulu · My Delulu Diary",
    };
    return { page: clamped, module: mod, label: labels[clamped] ?? mod.title };
  }

  if (clamped >= 33 && clamped <= 37) {
    const labels: Record<number, string> = {
      33: "My Little Universe & My Music World",
      34: "En Screen Ulagam & En Comfort Zone",
      35: "If You Know Me, You Know & My Style Diary",
      36: "Gaming Moments",
      37: "Fvrt Instagram Stories & Open-air Moments",
    };
    return { page: clamped, module: mod, label: labels[clamped] ?? mod.title };
  }

  if (clamped >= 38 && clamped <= 42) {
    const labels: Record<number, string> = {
      38: "The Year I Lived & Little Victories",
      39: "Idhuvum Kathukiten & Marakka Mudiyatha Experiences",
      40: "People Who Made My Year & Ennaala Mudinjadhu",
      41: "Things I Didn't Expect & Letter to Future Self",
      42: "The Year I Lived · Closing Seal",
    };
    return { page: clamped, module: mod, label: labels[clamped] ?? mod.title };
  }

  const offset = clamped - 5;
  const monthIndex = Math.floor(offset / 2);
  const monthHalf = offset % 2 === 0 ? "calendar" : "reflection";
  const month = MONTHS_2027[monthIndex] ?? MONTHS_2027[0];

  return {
    page: clamped,
    module: mod,
    label: `${month.name} 2027 · ${monthHalf === "calendar" ? "Calendar & Days" : "Highlights"}`,
    monthIndex,
    monthHalf,
  };
}

/**
 * Returns leading empty slots (Sun=0..Sat=6) and day numbers 1..days for any month in 2027.
 */
export function get2027CalendarCells(monthIndex: number): Array<number | null> {
  const month = MONTHS_2027[monthIndex] ?? MONTHS_2027[0];
  const firstDayOfWeek = new Date(2027, monthIndex, 1).getDay();
  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= month.days; d++) {
    cells.push(d);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}
