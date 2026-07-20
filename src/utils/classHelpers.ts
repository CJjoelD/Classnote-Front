export const getSmartTitle = (cls: {
  title?: string;
  summary?: any;
  transcript?: string;
  createdAt?: string;
}): string => {
  if (cls.summary?.title) return cls.summary.title;
  if (cls.summary?.mainTopic) return cls.summary.mainTopic;
  if (cls.summary?.subject) return cls.summary.subject;

  if (cls.title && !cls.title.startsWith('recording_') && !cls.title.endsWith('.wav') && !cls.title.endsWith('.m4a')) {
    return cls.title;
  }

  if (cls.transcript) {
    const words = cls.transcript.trim().split(/\s+/).slice(0, 6).join(' ');
    if (words.length > 10) {
      const cleaned = words.replace(/^(Profesor|Estudiante|Moderador|Speaker|Entrevistador)[^:]*:\s*/gi, '').trim();
      if (cleaned.length > 10) {
        return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
      }
    }
  }

  if (cls.createdAt) {
    const d = new Date(cls.createdAt);
    const day = d.getDate().toString().padStart(2, '0');
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const year = d.getFullYear();
    return `Clase del ${day}/${month}/${year}`;
  }

  return 'Clase sin título';
};

export const getSmartSubtitle = (cls: {
  status?: string;
  duration?: string;
  transcript?: string;
  createdAt?: string;
}): string => {
  const parts: string[] = [];

  if (cls.createdAt) {
    const d = new Date(cls.createdAt);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) parts.push('Hoy');
    else if (diffDays === 1) parts.push('Ayer');
    else if (diffDays < 7) parts.push(`Hace ${diffDays} días`);
    else parts.push(d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }));
  }

  if (cls.duration) parts.push(cls.duration);

  if (cls.transcript) {
    const wordCount = cls.transcript.trim().split(/\s+/).filter(w => w.length > 0).length;
    parts.push(`${wordCount.toLocaleString()} palabras`);
  }

  return parts.join(' · ') || 'Sin datos';
};

export const getReadingTime = (text: string): string => {
  const wordsPerMinute = 200;
  const words = text.trim().split(/\s+/).length;
  const minutes = Math.ceil(words / wordsPerMinute);
  if (minutes < 1) return 'Menos de 1 min';
  if (minutes === 1) return '1 min de lectura';
  return `${minutes} min de lectura`;
};

export const getWordCount = (text: string): number => {
  return text.trim().split(/\s+/).filter(w => w.length > 0).length;
};

export const getParagraphCount = (text: string): number => {
  return text.split(/\n\s*\n/).filter(p => p.trim().length > 0).length;
};
