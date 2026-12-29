export interface User {
  id: string;
  username: string;
  name: string;
  role: 'USER' | 'ADMIN';
  timezone: string;
}

export interface LocalTime {
  utc: string;
  local: string;
  timezone: string;
  display: string;
}

export interface Photo {
  id: string;
  url: string;
  width: number;
  height: number;
}

export interface Category {
  id: string;
  name: string;
  path: string[];
  children: Category[];
}

export interface PortalEvent {
  id: string;
  title: string;
  description: string;
  category: { id: string; name: string; path: string[] };
  status: 'published' | 'unpublished';
  publishAt: LocalTime;
  createdBy: { id: string; name: string };
  media: Photo[];
}

export interface AdminEvent extends PortalEvent {
  createdBy: { id: string; name: string; username: string };
  createdAt: LocalTime;
  media: (Photo & { mimeType: string; sizeBytes: number })[];
  deletedAt: LocalTime | null;
  deletedBy: { id: string; name: string; username: string } | null;
}

export interface EventPage<T = PortalEvent> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number; serverTime: string };
}
