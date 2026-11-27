import type {
  AuditorDashboardData,
  CreateUserPayload,
  LoadPalletPayload,
  Shuttle,
  UpdateUserPayload,
  User,
  WarehouseState,
} from '../types/warehouse';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  (typeof __API_BASE_URL__ !== 'undefined' ? __API_BASE_URL__ : '') ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '');

const STORAGE_KEY = 'gridflow_wms_auth';

interface StoredAuth {
  access: string;
  refresh: string;
  user: User;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

let unauthorizedListener: (() => void) | null = null;

export function setUnauthorizedListener(listener: (() => void) | null) {
  unauthorizedListener = listener;
}

export function getStoredAuth(): StoredAuth | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredAuth;
  } catch {
    return null;
  }
}

export function setStoredAuth(auth: StoredAuth | null) {
  if (!auth) {
    sessionStorage.removeItem(STORAGE_KEY);
    return;
  }
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
}

function extractErrorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== 'object') return fallback;
  const record = data as Record<string, unknown>;
  if (typeof record.detail === 'string') return record.detail;
  if (Array.isArray(record.non_field_errors) && typeof record.non_field_errors[0] === 'string') {
    return record.non_field_errors[0];
  }
  const messages: string[] = [];
  for (const [key, val] of Object.entries(record)) {
    if (Array.isArray(val) && val.length > 0) {
      messages.push(`${key}: ${String(val[0])}`);
    } else if (typeof val === 'string') {
      messages.push(`${key}: ${val}`);
    }
  }
  return messages.length > 0 ? messages.join(' ') : fallback;
}

async function tryRefreshAccessToken(): Promise<string | null> {
  const stored = getStoredAuth();
  if (!stored?.refresh) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: stored.refresh }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access?: string };
    if (!data.access) return null;
    setStoredAuth({ ...stored, access: data.access });
    return data.access;
  } catch {
    return null;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  retryOnAuth = true
): Promise<T> {
  const stored = getStoredAuth();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (stored?.access) {
    headers.set('Authorization', `Bearer ${stored.access}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && retryOnAuth && stored?.refresh && !path.includes('/auth/login/')) {
    const newAccess = await tryRefreshAccessToken();
    if (newAccess) {
      return request<T>(path, options, false);
    }
    setStoredAuth(null);
    unauthorizedListener?.();
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let parsed: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    parsed = await response.json();
  }

  if (!response.ok) {
    if (response.status === 401 && !path.includes('/auth/login/')) {
      setStoredAuth(null);
      unauthorizedListener?.();
    }
    throw new ApiError(
      extractErrorMessage(parsed, `Request failed with status ${response.status}`),
      response.status
    );
  }

  return parsed as T;
}

export const api = {
  async login(username: string, password: string): Promise<StoredAuth> {
    const data = await request<StoredAuth>(
      '/api/auth/login/',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      },
      false
    );
    setStoredAuth(data);
    return data;
  },

  getMe(): Promise<User> {
    return request<User>('/api/auth/me/');
  },

  getWarehouseState(): Promise<WarehouseState> {
    return request<WarehouseState>('/api/warehouse/state/');
  },

  loadPallet(payload: LoadPalletPayload): Promise<WarehouseState> {
    return request<WarehouseState>('/api/warehouse/load/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  unloadPallet(locationCode: string): Promise<WarehouseState> {
    return request<WarehouseState>(
      `/api/warehouse/locations/${encodeURIComponent(locationCode)}/unload/`,
      { method: 'POST' }
    );
  },

  getShuttleStatus(): Promise<Shuttle> {
    return request<Shuttle>('/api/shuttle/');
  },

  getAuditorDashboard(): Promise<AuditorDashboardData> {
    return request<AuditorDashboardData>('/api/auditor/dashboard/');
  },

  listUsers(): Promise<User[]> {
    return request<User[]>('/api/users/');
  },

  createUser(payload: CreateUserPayload): Promise<User> {
    return request<User>('/api/users/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateUser(userId: number, payload: UpdateUserPayload): Promise<User> {
    return request<User>(`/api/users/${userId}/`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  resetUserPassword(userId: number, password: string): Promise<{ detail: string }> {
    return request<{ detail: string }>(`/api/users/${userId}/reset-password/`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
  },

  deleteUser(userId: number): Promise<void> {
    return request<void>(`/api/users/${userId}/`, {
      method: 'DELETE',
    });
  },
};
