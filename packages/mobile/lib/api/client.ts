import axios, {
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { config } from '../../constants/config';
import { useAuthStore } from '../../store/auth.store';
import { getDeviceId } from '../device-id';

const axiosInstance = axios.create({
  baseURL: config.API_BASE_URL,
  timeout: config.API_TIMEOUT,
  headers: { 'Content-Type': 'application/json' },
});

// 401 handling state
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: Error | null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
    } else {
      resolve();
    }
  });
  failedQueue = [];
};

// Request interceptor - add auth token
axiosInstance.interceptors.request.use(
  async (reqConfig: InternalAxiosRequestConfig) => {
    const { session } = useAuthStore.getState();
    if (session?.accessToken) {
      reqConfig.headers.Authorization = `Bearer ${session.accessToken}`;
    }
    return reqConfig;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle 401
axiosInstance.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    if (!originalRequest || originalRequest._retry) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      const errorData = error.response.data as { error?: { code?: string } } | undefined;
      const errorCode = errorData?.error?.code;

      // Skip refresh for auth endpoints
      if (
        originalRequest.url?.includes('/auth/login') ||
        originalRequest.url?.includes('/auth/refresh')
      ) {
        return Promise.reject(error);
      }

      // Immediate logout for security errors - don't attempt refresh
      if (
        errorCode === 'TOKEN_REUSE_DETECTED' ||
        errorCode === 'SESSION_REVOKED' ||
        errorCode === 'DEVICE_MISMATCH'
      ) {
        useAuthStore.getState().logout('Your session was terminated for security reasons.');
        return Promise.reject(error);
      }

      // Queue if already refreshing
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => axiosInstance(originalRequest))
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { session } = useAuthStore.getState();
        if (!session?.refreshToken) {
          throw new Error('No refresh token');
        }

        const deviceId = await getDeviceId();
        const response = await axios.post(
          `${config.API_BASE_URL}/v1/auth/refresh`,
          {
            refreshToken: session.refreshToken,
            deviceId,
          }
        );

        const newSession = {
          accessToken: response.data.accessToken,
          refreshToken: response.data.refreshToken,
          expiresAt: response.data.expiresAt,
        };

        useAuthStore.getState().updateSession(newSession);
        processQueue(null);

        originalRequest.headers.Authorization = `Bearer ${newSession.accessToken}`;
        return axiosInstance(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError as Error);
        useAuthStore.getState().logout('Your session has expired. Please log in again.');
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export const apiClient = axiosInstance;
