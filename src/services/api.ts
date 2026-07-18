import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Leer URL del backend desde variables de entorno de Expo nativas o usar localhost en Web
const API_URL = Platform.OS === 'web'
  ? 'http://localhost:5000/api'
  : (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api');

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar automáticamente el JWT en cada petición
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('@classnote_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error al recuperar el token de AsyncStorage:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Endpoints y llamadas al backend mapeadas
export const authService = {
  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data; // Retorna { token, user }
  },

  register: async (name: string, email: string, password: string, role?: 'student' | 'company') => {
    const response = await api.post('/auth/register', { name, email, password, role });
    return response.data; // Retorna { token, user }
  },

  loginWithFirebase: async (idToken: string, provider: 'google' | 'facebook') => {
    const response = await api.post('/auth/firebase', { idToken, provider });
    return response.data; // Cambia el idToken de Firebase por un JWT local del backend
  },
};

export const classService = {
  getClasses: async () => {
    const response = await api.get('/classes');
    return response.data; // Retorna lista de clases
  },

  getClassDetail: async (classId: string) => {
    const response = await api.get(`/classes/${classId}`);
    return response.data; // Retorna detalle de la clase (incluye tasks y reminders)
  },

  deleteClass: async (classId: string) => {
    const response = await api.delete(`/classes/${classId}`);
    return response.data;
  },

  uploadAudio: async (audioUri: string, title: string) => {
    const formData = new FormData();
    
    // Obtener nombre del archivo y tipo a partir del URI del audio local
    const uriParts = audioUri.split('/');
    const filename = uriParts[uriParts.length - 1];
    
    // Configurar el archivo de audio para adjuntarlo en el FormData
    // @ts-ignore: React Native requiere este objeto particular para FormData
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
    
    return response.data; // Retorna la clase guardada con su estado preliminar
  },
};

export const taskService = {
  getTasks: async () => {
    const response = await api.get('/tasks');
    return response.data; // Retorna lista de Tareas
  },

  addTask: async (title: string, isUrgent: boolean, dueDate: string) => {
    const response = await api.post('/tasks', { title, isUrgent, dueDate });
    return response.data; // Retorna la Tarea creada
  },

  toggleTaskStatus: async (taskId: string, isCompleted: boolean) => {
    const response = await api.put(`/tasks/${taskId}`, { isCompleted });
    return response.data; // Retorna la Tarea actualizada
  },

  updateTask: async (taskId: string, updates: { title?: string; isUrgent?: boolean; dueDate?: string; isCompleted?: boolean }) => {
    const response = await api.put(`/tasks/${taskId}`, updates);
    return response.data; // Retorna la Tarea actualizada
  },

  deleteTask: async (taskId: string) => {
    const response = await api.delete(`/tasks/${taskId}`);
    return response.data; // Retorna mensaje de éxito
  },
};

export const reminderService = {
  getReminders: async () => {
    const response = await api.get('/reminders');
    return response.data; // Retorna lista de recordatorios y alertas
  },
};

export interface Device {
  id: string;
  macAddress: string;
  name?: string | null;
  status: 'active' | 'inactive';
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
