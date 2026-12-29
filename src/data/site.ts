export const REPO_URL = 'https://github.com/ldlda/vita-dream-dispatch';
export const SHIM_URL = 'https://github.com/ldlda/vita-dream-dispatch/tree/main/shim';
export const TOTAL_CHALLENGE_DAYS = 24;

export interface CalendarSlot {
  date: string;
  label: string;
  day?: number;
  holiday?: string;
}

/** Exact 5-week Mon–Fri Batch 5 schedule from 30daychallenge.xyz (Dec 21, 2026 – Jan 22, 2027). */
export const BATCH_5_CALENDAR: CalendarSlot[][] = [
  [
    { day: 1, date: '2026-12-21', label: 'Dec 21' },
    { day: 2, date: '2026-12-22', label: 'Dec 22' },
    { day: 3, date: '2026-12-23', label: 'Dec 23' },
    { day: 4, date: '2026-12-24', label: 'Dec 24' },
    { day: 5, date: '2026-12-25', label: 'Dec 25' },
  ],
  [
    { day: 6, date: '2026-12-28', label: 'Dec 28' },
    { day: 7, date: '2026-12-29', label: 'Dec 29' },
    { day: 8, date: '2026-12-30', label: 'Dec 30' },
    { day: 9, date: '2026-12-31', label: 'Dec 31' },
    { date: '2027-01-01', label: 'Jan 1', holiday: 'Off' },
  ],
  [
    { day: 10, date: '2027-01-04', label: 'Jan 4' },
    { day: 11, date: '2027-01-05', label: 'Jan 5' },
    { day: 12, date: '2027-01-06', label: 'Jan 6' },
    { day: 13, date: '2027-01-07', label: 'Jan 7' },
    { day: 14, date: '2027-01-08', label: 'Jan 8' },
  ],
  [
    { day: 15, date: '2027-01-11', label: 'Jan 11' },
    { day: 16, date: '2027-01-12', label: 'Jan 12' },
    { day: 17, date: '2027-01-13', label: 'Jan 13' },
    { day: 18, date: '2027-01-14', label: 'Jan 14' },
    { day: 19, date: '2027-01-15', label: 'Jan 15' },
  ],
  [
    { day: 20, date: '2027-01-18', label: 'Jan 18' },
    { day: 21, date: '2027-01-19', label: 'Jan 19' },
    { day: 22, date: '2027-01-20', label: 'Jan 20' },
    { day: 23, date: '2027-01-21', label: 'Jan 21' },
    { day: 24, date: '2027-01-22', label: 'Jan 22' },
  ],
];
