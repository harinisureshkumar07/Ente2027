export type DateRangePreset = "today" | "7d" | "30d" | "all" | "custom";

export interface AdminChapterMetric {
  id: string;
  label: string;
  count: number;
}

export interface AdminSeriesPoint {
  date: string;
  signups: number;
  activeUsers: number;
  textSaves: number;
  photoUploads: number;
  mp3Uploads: number;
}

export interface AdminAnalyticsSummary {
  analyticsStartedAt: string;
  dateRange: {
    start: string;
    end: string;
    todayIst: string;
  };
  userMetrics: {
    totalLifetimeSignups: number;
    baselineSignups: number;
    existingRegisteredAccounts: number;
    newSignupsToday: number;
    newSignupsInRange: number;
    deletedAccountsTotal: number;
    deletedAccountsInRange: number;
    dailyActiveUsersToday: number;
    activeUsersInRange: number;
    returningUsersInRange: number;
    usersWithSavedEntries: number;
  };
  engagement: {
    textSaves: number;
    photoUploads: number;
    mp3Uploads: number;
    sectionDownloads: number;
    completeDownloads: number;
    chapters: AdminChapterMetric[];
  };
  storage: {
    totalUsedBytes: number;
    totalImageBytes: number;
    totalAudioBytes: number;
    averageBytesPerUser: number;
    usersApproachingLimit: number;
    usersAtLimit: number;
    totalQuotaBytes: number;
  };
  series: AdminSeriesPoint[];
}

export function getIstDateString(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function shiftIstDate(istDate: string, deltaDays: number): string {
  const [y, m, d] = istDate.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return utc.toISOString().slice(0, 10);
}
