// Definición de tipos generales para ClassNote Box (Spotify Theme)

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

export type ClassStatus = 'Listo' | 'Procesando' | 'Pendiente';

export interface ClassNote {
  id: string;
  title: string;
  date: string; // Ej: "Hoy", "Ayer", "Jueves 10 abr"
  rawDate: string; // Formato ISO
  duration: string; // Ej: "1h 12min", "45min"
  audioUri?: string;
  status: ClassStatus;
  summary?: string; // Resumen de IA en Markdown o Bullet Points
  transcript?: string; // Transcripción de audio generada
  keywords?: string[]; // Conceptos clave extraídos por IA
}

export interface Task {
  id: string;
  title: string;
  dueDate: string; // Ej: "10 abr", "Mañana"
  isCompleted: boolean;
  isUrgent: boolean;
}

export interface AuthState {
  userToken: string | null;
  userData: User | null;
  isLoading: boolean;
}
