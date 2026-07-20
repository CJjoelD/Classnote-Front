import axios, { AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

function resolveApiUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api';

  if (Platform.OS === 'web') {
    return configured;
  }

  // On native, if URL still points to localhost, it won't reach the emulator/device.
  // Use 10.0.2.2 (Android emulator) or fallback to configured URL.
  if (configured.includes('localhost') || configured.includes('127.0.0.1')) {
    return configured.replace(/localhost|127\.0\.0\.1/g, '10.0.2.2');
  }

  return configured;
}

const API_URL = resolveApiUrl();

export const api = axios.create({
  baseURL: API_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let unauthorizedHandler: (() => void) | null = null;

export const setAuthErrorHandler = (handler: () => void) => {
  unauthorizedHandler = handler;
};

api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('@classnote_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {}
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      await AsyncStorage.multiRemove([
        '@classnote_token',
        '@classnote_user',
        '@classnote_role',
      ]);
      unauthorizedHandler?.();
    }
    return Promise.reject(error);
  }
);

export const authService = {
  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  register: async (name: string, email: string, password: string, role?: 'student' | 'company') => {
    const response = await api.post('/auth/register', { name, email, password, role });
    return response.data;
  },

  loginWithFirebase: async (idToken: string, provider: 'google' | 'facebook') => {
    const response = await api.post('/auth/firebase', { idToken, provider });
    return response.data;
  },
};

export const classService = {
  getClasses: async () => {
    const response = await api.get('/classes');
    return response.data;
  },

  getClassDetail: async (classId: string) => {
    const response = await api.get(`/classes/${classId}`);
    return response.data;
  },

  deleteClass: async (classId: string) => {
    const response = await api.delete(`/classes/${classId}`);
    return response.data;
  },

  uploadAudio: async (audioUri: string, title: string) => {
    const formData = new FormData();

    const uriParts = audioUri.split('/');
    const filename = uriParts[uriParts.length - 1];

    // @ts-ignore: React Native FormData file object
    formData.append('audio', {
      uri: audioUri,
      name: filename || 'recording.m4a',
      type: 'audio/m4a',
    });

    formData.append('title', title);

    const response = await api.post('/classes/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  },
};

export const taskService = {
  getTasks: async () => {
    const response = await api.get('/tasks');
    return response.data;
  },

  addTask: async (title: string, isUrgent: boolean, dueDate: string) => {
    const response = await api.post('/tasks', { title, isUrgent, dueDate });
    return response.data;
  },

  toggleTaskStatus: async (taskId: string, isCompleted: boolean) => {
    const response = await api.put(`/tasks/${taskId}`, { isCompleted });
    return response.data;
  },

  updateTask: async (taskId: string, updates: { title?: string; isUrgent?: boolean; dueDate?: string; isCompleted?: boolean }) => {
    const response = await api.put(`/tasks/${taskId}`, updates);
    return response.data;
  },

  deleteTask: async (taskId: string) => {
    const response = await api.delete(`/tasks/${taskId}`);
    return response.data;
  },
};

export const reminderService = {
  getReminders: async () => {
    const response = await api.get('/reminders');
    return response.data;
  },
};

export interface Device {
  id: string;
  deviceId?: string;
  macAddress?: string;
  name?: string | null;
  status: 'active' | 'inactive';
  isOnline?: boolean;
  recordingState?: 'idle' | 'recording' | 'uploading' | 'processing' | 'finished';
  lastSeenAt?: string | null;
  createdAt: string;
}

export const deviceService = {
  getDevices: async (): Promise<Device[]> => {
    const response = await api.get('/devices');
    return response.data;
  },
};

export default api;
