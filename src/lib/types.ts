export type Section = 'games' | 'resources';
export type ResourceType = 'html' | 'bundle' | 'zip' | 'pdf' | 'audio' | 'video' | 'link';
export type BookingStatus = 'new' | 'contacted' | 'scheduled';

export interface ContentItem {
  id: string;
  created_at: string;
  section: Section;
  title: string;
  description: string | null;
  level: string;
  resource_type: ResourceType;
  file_url: string | null;
  file_path: string | null;
  bundle_prefix: string | null;
  repo_url: string | null;
  external_url: string | null;
  cover_url: string | null;
  cover_path: string | null;
  published: boolean;
}

export interface Booking {
  id: string;
  created_at: string;
  tutor: string;
  name: string;
  email: string;
  lesson_time: string | null;
  level: string | null;
  goal: string | null;
  status: BookingStatus;
}

export const LEVELS = ['All Levels', 'Beginner', 'Intermediate', 'Advanced'] as const;

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  html: 'HTML Game',
  bundle: 'Interactive Project',
  zip: 'ZIP Archive',
  pdf: 'PDF',
  audio: 'Audio',
  video: 'Video',
  link: 'Interactive Link',
};

export function itemUrl(item: ContentItem): string {
  return item.file_url || item.external_url || '#';
}

/** True when the item is an uploaded web page/project we render in the in-site player. */
export function isPlayable(item: Pick<ContentItem, 'resource_type' | 'file_url'>): boolean {
  if (item.resource_type === 'html') return Boolean(item.file_url);
  if (item.resource_type === 'bundle') return /\.html?$/i.test(item.file_url ?? '');
  return false;
}

/** In-site route for an item: player route for playable items and games, else null (open the file/link). */
export function playerRoute(item: ContentItem): string | null {
  if (item.section === 'games') return `/games/${item.id}`;
  return isPlayable(item) ? `/resources/${item.id}` : null;
}
