import axios, { AxiosError } from 'axios';

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let authToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setApiToken(token: string | null): void {
  authToken = token;
}

export function setUnauthorizedHandler(cb: () => void): void {
  onUnauthorizedCallback = cb;
}

export function generateRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

apiClient.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  if (!config.headers['X-Request-ID']) {
    config.headers['X-Request-ID'] = generateRequestId();
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ error?: { code?: string; message?: string }; message?: string }>) => {
    if (error.response?.status === 401 && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    return Promise.reject(error);
  }
);

export interface ApiErrorSummary {
  code: string;
  message: string;
  status: number;
  isConflict: boolean;
  isNetworkError: boolean;
}

export function parseApiError(error: unknown): ApiErrorSummary {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return {
        code: 'NETWORK_ERROR',
        message: 'Cannot reach the TUGON server. Check connectivity or continue in Local Demo Mode.',
        status: 0,
        isConflict: false,
        isNetworkError: true,
      };
    }
    const data = error.response.data as
      | { error?: { code?: string; message?: string }; message?: string }
      | undefined;
    const status = error.response.status;
    const code = data?.error?.code || (status === 409 ? 'STALE_EDIT' : status === 403 ? 'FORBIDDEN' : 'API_ERROR');
    const message =
      data?.error?.message ||
      data?.message ||
      (status === 409
        ? 'This record was updated by another user. Reload the latest version before saving.'
        : status === 403
          ? 'You do not have permission to perform this action.'
          : 'Request failed.');
    return {
      code,
      message,
      status,
      isConflict: status === 409,
      isNetworkError: false,
    };
  }
  return {
    code: 'UNKNOWN',
    message: error instanceof Error ? error.message : 'An unexpected error occurred.',
    status: 500,
    isConflict: false,
    isNetworkError: false,
  };
}

export interface LoginApiResult {
  token: string;
  user: {
    id: string;
    username: string;
    email: string;
    fullName: string;
    officeId: string;
    roles: string[];
  };
}

export interface RemoteTemplateItem {
  code: string;
  name: string;
  category_code?: string;
  body_template?: string;
}

export async function loginWithApi(
  username: string,
  password: string,
  officeId: string
): Promise<LoginApiResult> {
  const response = await apiClient.post<{ data: LoginApiResult }>('/auth/login', {
    username,
    password,
    officeId,
  });
  return response.data.data;
}

export async function fetchTemplatesFromApi(categoryCode?: string): Promise<RemoteTemplateItem[]> {
  const params = categoryCode ? { categoryCode } : undefined;
  const response = await apiClient.get<{ data: RemoteTemplateItem[] }>('/templates', { params });
  return response.data.data;
}

export async function composeLetterViaApi(payload: {
  caseId: string;
  templateCode: string;
  customMessage?: string;
  recipientOfficeIds: string[];
}): Promise<Record<string, unknown>> {
  const response = await apiClient.post<{ data: Record<string, unknown> }>('/letters', payload);
  return response.data.data;
}
