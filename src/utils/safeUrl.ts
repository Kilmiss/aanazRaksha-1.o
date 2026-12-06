const ALLOWED_MAPS_HOSTS = new Set([
  'maps.google.com',
  'www.google.com',
  'google.com',
  'maps.app.goo.gl',
  'goo.gl',
]);

const SAFE_RASTER_DATA_URI = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;

/**
 * Validates that an external Google Maps URI uses HTTPS and points to an
 * allowlisted Google Maps host, blocking javascript:, data:, or phishing URLs.
 */
export function sanitizeExternalMapsUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_MAPS_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Validates profile image sources (allowing HTTPS URLs or safe raster base64 data URIs),
 * blocking javascript:, data:text/html, and data:image/svg+xml payloads.
 */
export function sanitizeImageSrc(rawSrc: string | null | undefined): string | null {
  if (!rawSrc || typeof rawSrc !== 'string') return null;
  const trimmed = rawSrc.trim();
  if (!trimmed) return null;

  if (SAFE_RASTER_DATA_URI.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
