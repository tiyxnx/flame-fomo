'use client';

import { useSyncExternalStore } from 'react';
import { getLocalIsoDate, getOffsetLocalIsoDate } from '@/lib/dateUtils';

export interface ClientClockSnapshot {
  isReady: boolean;
  nowMs: number;
  todayStr: string;
  tomorrowStr: string;
  sevenDaysLaterStr: string;
  todayDayName: 'Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  formattedHeroDate: string;
  minutesSinceMidnight: number;
  todayTimeMs: number;
}

const DAY_NAMES: readonly ('Sunday' | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday')[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const SERVER_SNAPSHOT: ClientClockSnapshot = {
  isReady: false,
  nowMs: 0,
  todayStr: '',
  tomorrowStr: '',
  sevenDaysLaterStr: '',
  todayDayName: 'Monday',
  formattedHeroDate: '',
  minutesSinceMidnight: 0,
  todayTimeMs: 0,
};

let cachedBucketKey = '';
let cachedClientSnapshot: ClientClockSnapshot | null = null;
const listeners = new Set<() => void>();
let intervalStarted = false;

function buildClientSnapshot(): ClientClockSnapshot {
  const now = new Date();
  const minuteBucket = `${getLocalIsoDate(now)}:${now.getHours()}:${now.getMinutes()}`;
  if (cachedClientSnapshot && cachedBucketKey === minuteBucket) {
    return cachedClientSnapshot;
  }

  const todayStr = getLocalIsoDate(now);
  cachedBucketKey = minuteBucket;
  cachedClientSnapshot = {
    isReady: true,
    nowMs: now.getTime(),
    todayStr,
    tomorrowStr: getOffsetLocalIsoDate(1, now),
    sevenDaysLaterStr: getOffsetLocalIsoDate(7, now),
    todayDayName: DAY_NAMES[now.getDay()],
    formattedHeroDate: now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    minutesSinceMidnight: now.getHours() * 60 + now.getMinutes(),
    todayTimeMs: now.getTime(),
  };

  return cachedClientSnapshot;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window !== 'undefined' && !intervalStarted) {
    intervalStarted = true;
    window.setInterval(() => {
      buildClientSnapshot();
      listeners.forEach((cb) => cb());
    }, 30000);
  }
  return () => {
    listeners.delete(listener);
  };
}

function getClientSnapshot(): ClientClockSnapshot {
  return buildClientSnapshot();
}

function getServerSnapshot(): ClientClockSnapshot {
  return SERVER_SNAPSHOT;
}

/**
 * Hydration-safe shared local clock snapshot powered by useSyncExternalStore.
 * Eliminates synchronous setState calls in useEffect and avoids UTC date shifts.
 */
export function useClientClock(): ClientClockSnapshot {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
