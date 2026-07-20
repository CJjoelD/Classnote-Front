import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastMessage {
  id: string;
  type: ToastType;
  text: string;
  duration?: number;
}

interface ToastContextType {
  toast: (type: ToastType, text: string, duration?: number) => void;
}

const ToastContext = createContext<ToastContextType>({ toast: () => {} });

export const useToast = () => useContext(ToastContext);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { colors } = useTheme();
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const removeToast = useCallback((id: string) => {
    setMessages(prev => prev.filter(m => m.id !== id));
    const t = timers.current.get(id);
    if (t) { clearTimeout(t); timers.current.delete(id); }
  }, []);

  const toast = useCallback((type: ToastType, text: string, duration = 3000) => {
    const id = Date.now().toString() + Math.random().toString(36).slice(2);
    setMessages(prev => [...prev.slice(-3), { id, type, text, duration }]);
    const timer = setTimeout(() => removeToast(id), duration);
    timers.current.set(id, timer);
  }, [removeToast]);

  useEffect(() => {
    return () => { timers.current.forEach(t => clearTimeout(t)); };
  }, []);

  const getIcon = (type: ToastType): string => {
    switch (type) {
      case 'success': return 'checkmark-circle';
      case 'error': return 'close-circle';
      case 'warning': return 'warning';
      case 'info': return 'information-circle';
    }
  };

  const getColor = (type: ToastType): string => {
    switch (type) {
      case 'success': return colors.accent;
      case 'error': return colors.error;
      case 'warning': return '#FFA000';
      case 'info': return colors.processingText;
    }
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <View style={styles.container} pointerEvents="box-none">
        {messages.map(msg => (
          <Animated.View
            key={msg.id}
            style={[styles.toast, { backgroundColor: colors.card, borderLeftColor: getColor(msg.type), borderColor: colors.borderCard }]}
          >
            <TouchableOpacity
              style={styles.toastInner}
              onPress={() => removeToast(msg.id)}
              activeOpacity={0.8}
            >
              <Ionicons name={getIcon(msg.type) as any} size={18} color={getColor(msg.type)} />
              <Text style={[styles.toastText, { color: colors.text }]} numberOfLines={2}>{msg.text}</Text>
            </TouchableOpacity>
          </Animated.View>
        ))}
      </View>
    </ToastContext.Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 60,
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    borderLeftWidth: 3,
  },
  toastInner: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  toastText: {
    fontSize: 13,
    fontWeight: '500',
    flex: 1,
    lineHeight: 18,
  },
});
