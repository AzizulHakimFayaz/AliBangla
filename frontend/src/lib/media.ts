const MEDIA_BASE = process.env.NEXT_PUBLIC_MEDIA_URL || 'http://localhost:4000/media';

export function resolveMediaUrl(path?: string | null, fallback = '/images/prod-leather-bag.jpg'): string {
  if (!path) return fallback;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/')) {
    return path;
  }
  return `${MEDIA_BASE.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}
