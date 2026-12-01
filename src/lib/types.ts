import { fileUrl } from './pocketbase-config';

export type Section = 'games' | 'resources';
export type ResourceType = 'html' | 'bundle' | 'zip' | 'pdf' | 'audio' | 'video' | 'link';
export type BookingStatus = 'new' | 'contacted' | 'scheduled';
export type Role = 'student' | 'admin';

/* ───────────── Raw PocketBase records ───────────── */

interface BaseRecord {
  id: string;
  collectionId: string;
  collectionName: string;
  created: string;
  updated: string;
}

export interface ContentRecord extends BaseRecord {
  title: string;
  description: string;
  section: Section;
  level: string;
  resource_type: ResourceType;
  price_rub: number;
  is_premium: boolean;
  file: string;
  cover: string;
  bundle_files: string[];
  /** Original relative path → stored PocketBase filename, for multi-file projects. */
  bundle_manifest: Record<string, string> | null;
  external_url: string;
  repo_url: string;
  entry_file: string;
  published: boolean;
}

export interface BookingRecord extends BaseRecord {
  tutor: string;
  student_name: string;
  student_email: string;
  lesson_time: string;
  level: string;
  goal: string;
  status: BookingStatus;
}

export interface UserRecord extends BaseRecord {
  email: string;
  name: string;
  role: Role;
  verified: boolean;
}

export interface ProgressRecord extends BaseRecord {
  user: string;
  content_item: string;
  score: number;
  completed: boolean;
  expand?: { content_item?: ContentRecord };
}

export interface CourseAccessRecord extends BaseRecord {
  user: string;
  content_item: string;
  payment_provider: string;
  payment_id: string;
  granted_at: string;
  expand?: { content_item?: ContentRecord };
}

/* ───────────── UI shapes (kept from the Supabase version) ───────────── */

export interface ContentItem {
  id: string;
  created_at: string;
  section: Section;
  title: string;
  description: string | null;
  level: string;
  resource_type: ResourceType;
  /** Public URL of the uploaded file, or the bundle's entry page (served by /api/bundles). */
  file_url: string | null;
  /** True for multi-file projects (stored as bundle_files). */
  is_bundle: boolean;
  repo_url: string | null;
  external_url: string | null;
  cover_url: string | null;
  price_rub: number;
  is_premium: boolean;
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

export function bundleFileUrl(itemId: string, path: string): string {
  return `/api/bundles/${itemId}/${path.split('/').map(encodeURIComponent).join('/')}`;
}

export function toContentItem(r: ContentRecord): ContentItem {
  const isBundle = (r.bundle_files?.length ?? 0) > 0;
  return {
    id: r.id,
    created_at: r.created,
    section: r.section,
    title: r.title,
    description: r.description || null,
    level: r.level || 'All Levels',
    resource_type: r.resource_type,
    file_url: isBundle && r.entry_file ? bundleFileUrl(r.id, r.entry_file) : fileUrl('content_items', r.id, r.file),
    is_bundle: isBundle,
    repo_url: r.repo_url || null,
    external_url: r.external_url || null,
    cover_url: fileUrl('content_items', r.id, r.cover),
    price_rub: r.price_rub ?? 0,
    is_premium: Boolean(r.is_premium),
    published: r.published,
  };
}

export function toBooking(r: BookingRecord): Booking {
  return {
    id: r.id,
    created_at: r.created,
    tutor: r.tutor,
    name: r.student_name,
    email: r.student_email,
    lesson_time: r.lesson_time || null,
    level: r.level || null,
    goal: r.goal || null,
    status: r.status,
  };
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

/** In-site route for an item: the player for games and playable items, else null (open the file/link). */
export function playerRoute(item: ContentItem): string | null {
  if (item.section === 'games') return `/player/${item.id}`;
  return isPlayable(item) ? `/player/${item.id}` : null;
}
