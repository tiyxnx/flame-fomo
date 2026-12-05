import { EventItem } from '@/types';

/**
 * 1. Life@FLAME Google Apps Script Sports & Campus Calendar
 * Life at FLAME is only informational and official registration links are not out.
 * Per specification: Do NOT use Life@FLAME for events.
 */
export async function fetchLifeAtFlameCalendarEvents(): Promise<EventItem[]> {
  return [];
}

/**
 * 2. Club recruitment applications from Life@FLAME (disconnected)
 */
export async function fetchLifeAtFlameClubApplications(): Promise<EventItem[]> {
  return [];
}

/**
 * 3. Flagship Campus Fests (disconnected)
 */
export async function fetchLifeAtFlameFlagshipEvents(): Promise<EventItem[]> {
  return [];
}

/**
 * 4. Master Sync Function (disconnected)
 */
export async function syncLifeAtFlameAll(): Promise<{
  success: boolean;
  totalSynced: number;
  eventsCount: number;
  applicationsCount: number;
  items: EventItem[];
  error?: string;
}> {
  return {
    success: false,
    totalSynced: 0,
    eventsCount: 0,
    applicationsCount: 0,
    items: [],
    error: 'Life@FLAME sync has been disabled',
  };
}
