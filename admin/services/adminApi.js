import { supabase } from '../../src/utils/supabase';
import { apiUrl, resolveMediaUrl } from '../../src/utils/api';

const GET_CACHE_TTL_MS = 20_000;
const _getCache = new Map(); // path -> { expiresAt, data }
const _inFlightGets = new Map(); // path -> Promise

function normalizePayloadUrls(value) {
  if (Array.isArray(value)) {
    return value.map(normalizePayloadUrls);
  }
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if ((k === 'url' || k === 'cover_image_url') && typeof v === 'string') {
        out[k] = resolveMediaUrl(v);
      } else {
        out[k] = normalizePayloadUrls(v);
      }
    }
    return out;
  }
  return value;
}

export function clearAdminApiCache() {
  _getCache.clear();
  _inFlightGets.clear();
}

async function getAccessToken() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token || null;
}

export async function adminRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const isCacheableGet =
    method === 'GET' && !options.responseType && !options.fresh && !options.token;

  if (isCacheableGet) {
    const cached = _getCache.get(path);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    const existing = _inFlightGets.get(path);
    if (existing) {
      return existing;
    }
  } else if (method !== 'GET') {
    clearAdminApiCache();
  }

  const runFetch = async () => {
    const token = options.token || (await getAccessToken());
    if (!token) {
      throw new Error('Not authenticated.');
    }

    const headers = {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
    };

    if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(apiUrl(path), {
      ...options,
      method,
      headers,
      body:
        options.body && !(options.body instanceof FormData) && typeof options.body !== 'string'
          ? JSON.stringify(options.body)
          : options.body,
    });

    if (options.responseType === 'blob') {
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        const err = new Error(errJson.error || `Request failed (${res.status})`);
        err.status = res.status;
        throw err;
      }
      return res.blob();
    }

    const rawData = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(rawData.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = rawData;
      throw err;
    }

    const data = normalizePayloadUrls(rawData);
    if (isCacheableGet) {
      _getCache.set(path, { expiresAt: Date.now() + GET_CACHE_TTL_MS, data });
    }
    return data;
  };

  if (!isCacheableGet) {
    return runFetch();
  }

  const promise = runFetch().finally(() => {
    _inFlightGets.delete(path);
  });
  _inFlightGets.set(path, promise);
  return promise;
}

export async function uploadEventImagesWithProgress(eventId, files, isCover, onProgress) {
  clearAdminApiCache();
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated.');

  const formData = new FormData();
  Array.from(files).forEach((file) => {
    formData.append('images', file);
  });
  formData.append('is_cover', isCover ? 'true' : 'false');

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', apiUrl(`/api/admin/events/${eventId}/images`));
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };

    xhr.onload = () => {
      let body = {};
      try {
        body = JSON.parse(xhr.responseText || '{}');
      } catch {
        body = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        clearAdminApiCache();
        resolve(body);
      } else {
        reject(new Error(body.error || `Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during image upload.'));
    xhr.send(formData);
  });
}

export async function replaceEventImageWithProgress(imageId, file, onProgress) {
  clearAdminApiCache();
  const token = await getAccessToken();
  if (!token) throw new Error('Not authenticated.');

  const formData = new FormData();
  formData.append('image', file);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', apiUrl(`/api/admin/images/${imageId}/replace`));
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    };

    xhr.onload = () => {
      let body = {};
      try {
        body = JSON.parse(xhr.responseText || '{}');
      } catch {
        body = {};
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        clearAdminApiCache();
        resolve(body);
      } else {
        reject(new Error(body.error || `Image replacement failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during image replacement.'));
    xhr.send(formData);
  });
}
