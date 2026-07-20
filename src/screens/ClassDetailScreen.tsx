import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  TextInput,
  Animated,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { Audio } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { RootStackScreenProps } from '../navigation/types';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { classService, taskService } from '../services/api';
import { getSmartTitle, getSmartSubtitle, getReadingTime, getWordCount } from '../utils/classHelpers';
import { Skeleton } from '../components/Skeleton';
import { EmptyState } from '../components/EmptyState';
import { PressableScale } from '../components/PressableScale';

const WAVEFORM_HEIGHTS = [15,30,20,45,10,25,40,60,35,20,50,45,30,15,40,55,30,25,45,60,35,10,30,50,40,25,45,15,30,55,40,20,35,50,25];

interface TaskDetailType { id: string; title: string; isCompleted: boolean; isUrgent: boolean; dueDate: string; }
interface ReminderDetailType { id: string; text: string; type: string; }
interface ClassDetailType {
  id: string; title: string; audioUrl: string | null; status: string; duration: string; date: string;
  transcript: string | null; summary: string | null; meetingMinutes?: string | null;
  tasks: TaskDetailType[]; reminders: ReminderDetailType[];
  keywords?: string[]; createdAt?: string;
}

const DEMO_CLASS_DATA_STUDENT: ClassDetailType = {
  id: 'demo', title: 'Clase Demo: Redes Neuronales Avanzadas', audioUrl: null, status: 'Listo', duration: '12m 45s', date: 'Hoy, 10:30 AM',
  transcript: `Profesor (00:02): Bienvenidos a la clase de Inteligencia Artificial. Hoy hablaremos de Redes Neuronales Convolucionales y su aplicación en la visión artificial. ¿Alguien recuerda cuál es la función principal de una capa convolucional?

Estudiante 1 (00:45): Creo que sirve para extraer características visuales de la imagen, como bordes, texturas y formas básicas a través de filtros.

Profesor (00:58): Excelente. Así es. Los filtros se deslizan por la imagen multiplicando los píxeles. Luego aplicamos la función de activación ReLU para introducir no linealidad, seguido de Max Pooling para reducir la dimensionalidad espacial.

Estudiante 2 (01:25): ¿La reducción de tamaño con Max Pooling hace que perdamos demasiada información?

Profesor (01:38): Buena pregunta. Sí, se pierde información espacial fina, pero ayuda a que la red sea invariante a pequeñas traslaciones y reduce el costo computacional drásticamente. Recuerden que para el laboratorio del próximo viernes deben implementar su propia arquitectura en PyTorch.

Estudiante 1 (02:10): Entendido. ¿Hay algún límite en la cantidad de capas que podemos usar?

Profesor (02:22): Depende del hardware. Con más capas se pueden aprender características más complejas, pero aumenta el riesgo de sobreajuste y desvanecimiento del gradiente. Estudien la arquitectura ResNet y cómo las conexiones residuales solucionan este problema.`,
  summary: `### Conceptos Clave\n• **Redes Neuronales Convolucionales (CNNs)**: Diseñadas especialmente para procesar cuadrículas de datos como imágenes.\n• **Capas Convolucionales**: Utilizan filtros (kernels) matemáticos para extraer mapas de características (bordes, formas).\n• **Función ReLU**: Agrega no linealidad eliminando valores negativos.\n• **Max Pooling**: Reduce el tamaño del mapa de características conservando solo los valores máximos locales.`,
  tasks: [
    { id: 'dt1', title: 'Estudiar arquitectura ResNet y conexiones residuales', isCompleted: false, isUrgent: true, dueDate: 'Próxima' },
    { id: 'dt2', title: 'Implementar arquitectura CNN en PyTorch para el laboratorio', isCompleted: false, isUrgent: true, dueDate: 'Viernes' },
    { id: 'dt3', title: 'Repasar conceptos de normalización', isCompleted: true, isUrgent: false, dueDate: 'Completado' },
  ],
  reminders: [
    { id: 'dr1', text: 'Examen parcial programado para el 22 de abril.', type: 'warning' },
    { id: 'dr2', text: 'Subir entregable del laboratorio antes de la medianoche del viernes.', type: 'urgent' },
  ]
};

const DEMO_CLASS_DATA_COMPANY: ClassDetailType = {
  id: 'demo', title: 'Demo: Reunión Técnica Integración ESP32', audioUrl: null, status: 'Listo', duration: '10m 15s', date: 'Hoy, 09:15 AM',
  transcript: `Moderador (00:03): Buenos días equipo. Iniciamos la sesión semanal de desarrollo. Revisemos el estado de la integración con el ESP32 y el pipeline de transcripción.

Carlos (00:35): Hola a todos. Ya logramos que el ESP32 grabe en buffer circular de 16kHz y envíe el audio por WebSockets al backend de forma estable.

Moderador (00:58): Excelente avance. Diana, ¿cómo va el servicio de procesamiento de IA?

Diana (01:10): Ya integré Whisper para la transcripción y el modelo de lenguaje para extraer compromisos y resúmenes.

Moderador (01:40): Entendido. Debemos implementar una cola de mensajería asíncrona para que no bloquee el hilo principal. Carlos, asume la tarea de configurar Redis Queue.`,
  summary: `### Puntos Principales\n• **Integración ESP32**: El firmware IoT transmite audio a 16kHz de manera estable.\n• **Pipeline de IA**: Se completó la integración de Whisper y GPT.`,
  tasks: [
    { id: 'dt1', title: 'Configurar Redis Queue para procesamiento asíncrono', isCompleted: false, isUrgent: true, dueDate: 'Hoy' },
    { id: 'dt2', title: 'Optimizar prompt de análisis de IA', isCompleted: false, isUrgent: true, dueDate: 'Viernes' },
  ],
  reminders: [
    { id: 'dr1', text: 'Demo comercial programada para el próximo viernes.', type: 'warning' },
  ]
};

const splitIntoParagraphs = (transcript: string): Array<{ speaker?: string; timestamp?: string; text: string }> => {
  if (!transcript) return [];
  const paragraphs: Array<{ speaker?: string; timestamp?: string; text: string }> = [];
  const blocks = transcript.split(/\n\s*\n/);
  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    const speakerMatch = trimmed.match(/^([^:(]+)\s*\(([^)]+)\):(.*)$/s);
    if (speakerMatch) {
      const [, speaker, timestamp, speech] = speakerMatch;
      paragraphs.push({ speaker: speaker.trim(), timestamp, text: speech.trim() });
    } else {
      paragraphs.push({ text: trimmed });
    }
  }
  return paragraphs;
};

const highlightSearch = (text: string, search: string): React.ReactNode[] => {
  if (!search.trim()) return [{ text } as any];
  const parts: React.ReactNode[] = [];
  const regex = new RegExp(`(${search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const segments = text.split(regex);
  segments.forEach((segment, i) => {
    const isMatch = segment.toLowerCase() === search.toLowerCase();
    parts.push(isMatch ? (
      <Text key={i} style={{ backgroundColor: '#FFEB3B', color: '#1a1a1a', borderRadius: 3, paddingHorizontal: 1 }}>{segment}</Text>
    ) : (
      <Text key={i}>{segment}</Text>
    ));
  });
  return parts;
};

const PROCESSING_STEPS = [
  { key: 'audio', label: 'Recibiendo audio', icon: 'hardware-chip-outline' as const },
  { key: 'transcribe', label: 'Transcribiendo', icon: 'document-text-outline' as const },
  { key: 'analyze', label: 'Analizando', icon: 'analytics-outline' as const },
  { key: 'summary', label: 'Generando resumen', icon: 'bulb-outline' as const },
  { key: 'done', label: 'Completado', icon: 'checkmark-circle' as const },
];

export const ClassDetailScreen: React.FC<RootStackScreenProps<'ClassDetail'>> = ({ route, navigation }) => {
  const { classId, title } = route.params;
  const { colors, isDark } = useTheme();
  const { userRole } = useAuth();

  const [classDetail, setClassDetail] = useState<ClassDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeTab, setActiveTab] = useState<'summary' | 'transcript' | 'tasks' | 'alerts'>('summary');
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);
  const [isAudioLoading, setIsAudioLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchVisible, setSearchVisible] = useState(false);
  const [readingMode, setReadingMode] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const contentScrollRef = useRef<ScrollView>(null);

  const isTranscribing = classDetail?.status === 'Procesando' && !classDetail?.transcript;
  const hasTranscriptError = classDetail?.status === 'Pendiente' && !classDetail?.transcript;
  const isProcessing = classDetail?.status === 'Procesando' || classDetail?.status === 'Pendiente';

  const fetchClassDetail = async (showRefresh = false) => {
    if (classId === 'demo') {
      setClassDetail(userRole === 'company' ? DEMO_CLASS_DATA_COMPANY : DEMO_CLASS_DATA_STUDENT);
      setLoading(false);
      return;
    }
    if (showRefresh) setRefreshing(true);
    try {
      const data = await classService.getClassDetail(classId);
      setClassDetail(data);
    } catch {
      if (!showRefresh) {
        Alert.alert('Error', 'No pudimos cargar el análisis de la clase.');
        navigation.goBack();
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchClassDetail(); }, [classId]);

  useEffect(() => {
    if (classDetail?.status === 'Listo' && classDetail.transcript) {
      fadeAnim.setValue(0);
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }).start();
    }
  }, [classDetail?.status, classDetail?.transcript]);

  const retryLoad = async () => {
    setLoading(true);
    await fetchClassDetail();
  };

  const toggleDetectedTask = async (taskId: string, currentCompleted: boolean) => {
    try {
      if (classDetail) {
        setClassDetail({ ...classDetail, tasks: classDetail.tasks.map(t => t.id === taskId ? { ...t, isCompleted: !currentCompleted } : t) });
      }
      if (classId !== 'demo') await taskService.toggleTaskStatus(taskId, !currentCompleted);
    } catch { fetchClassDetail(); }
  };

  useEffect(() => { return () => { if (sound) sound.unloadAsync().catch(() => {}); }; }, [sound]);

  const handlePlayPause = async () => {
    if (!classDetail) return;
    if (sound) {
      try { if (isPlaying) { await sound.pauseAsync(); setIsPlaying(false); } else { await sound.playAsync(); setIsPlaying(true); } } catch {}
      return;
    }
    setIsAudioLoading(true);
    try {
      let audioUri = classDetail.audioUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
      if (classDetail.audioUrl && !classDetail.audioUrl.startsWith('http')) {
        const serverRoot = Platform.OS === 'web' ? 'http://localhost:5000' : (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api').replace('/api', '');
        audioUri = `${serverRoot}${classDetail.audioUrl}`;
      }
      const { sound: newSound } = await Audio.Sound.createAsync({ uri: audioUri }, { shouldPlay: true }, onPlaybackStatusUpdate);
      setSound(newSound);
      setIsPlaying(true);
    } catch { Alert.alert('Error', 'No se pudo cargar el audio.'); }
    finally { setIsAudioLoading(false); }
  };

  const onPlaybackStatusUpdate = (status: any) => {
    if (status.isLoaded) {
      setPlaybackPosition(status.positionMillis);
      setPlaybackDuration(status.durationMillis);
      if (status.didJustFinish) { setIsPlaying(false); setPlaybackPosition(0); }
    }
  };

  const skipAudio = async (direction: 'forward' | 'backward') => {
    if (!sound) return;
    const pos = direction === 'forward' ? Math.min(playbackPosition + 10000, playbackDuration) : Math.max(playbackPosition - 10000, 0);
    await sound.setPositionAsync(pos);
  };

  const formatAudioTime = (millis: number) => {
    const totalSeconds = Math.floor(millis / 1000);
    return `${Math.floor(totalSeconds / 60)}:${(totalSeconds % 60) < 10 ? '0' : ''}${totalSeconds % 60}`;
  };

  const handleCopyTranscript = async () => {
    if (!classDetail?.transcript) return;
    await Clipboard.setStringAsync(classDetail.transcript);
    Alert.alert('Copiado', 'Transcripción copiada al portapapeles.');
  };

  const handleShareTranscript = async () => {
    if (!classDetail?.transcript) return;
    if (Platform.OS === 'web') { Alert.alert('Compartir', 'Use Ctrl+C para copiar.'); return; }
    const filename = `transcripcion_${classDetail.title.replace(/[^a-zA-Z0-9]/g, '_')}.txt`;
    const content = `${classDetail.title}\n${classDetail.date}\n\n${classDetail.transcript}`;
    const file = new File(Paths.document, filename);
    (file as any).write(content, { encoding: 'utf8' });
    await Sharing.shareAsync(file.uri, { mimeType: 'text/plain', dialogTitle: 'Compartir transcripción' });
  };

  const handleDownloadTranscript = async () => {
    if (!classDetail?.transcript) return;
    const filename = `transcripcion_${classDetail.title.replace(/[^a-zA-Z0-9]/g, '_')}.txt`;
    const content = `${classDetail.title}\nFecha: ${classDetail.date}\nDuración: ${classDetail.duration}\n\n--- TRANSCRIPCIÓN ---\n\n${classDetail.transcript}`;
    if (Platform.OS === 'web') {
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } else {
      const file = new File(Paths.document, filename);
      (file as any).write(content, { encoding: 'utf8' });
      await Sharing.shareAsync(file.uri, { mimeType: 'text/plain', dialogTitle: 'Descargar transcripción' });
    }
  };

  const wordCount = useMemo(() => classDetail?.transcript ? getWordCount(classDetail.transcript) : 0, [classDetail?.transcript]);
  const readingTime = useMemo(() => classDetail?.transcript ? getReadingTime(classDetail.transcript) : '', [classDetail?.transcript]);
  const parsedParagraphs = useMemo(() => classDetail?.transcript ? splitIntoParagraphs(classDetail.transcript) : [], [classDetail?.transcript]);

  const matchCount = useMemo(() => {
    if (!classDetail?.transcript || !searchQuery.trim()) return 0;
    const regex = new RegExp(searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    return (classDetail.transcript.match(regex) || []).length;
  }, [classDetail?.transcript, searchQuery]);

  const displayTitle = useMemo(() => {
    if (!classDetail) return title;
    return getSmartTitle({ title: classDetail.title, summary: classDetail.summary as any, transcript: classDetail.transcript ?? undefined, createdAt: classDetail.createdAt });
  }, [classDetail, title]);

  const displaySubtitle = useMemo(() => {
    if (!classDetail) return '';
    return getSmartSubtitle({ status: classDetail.status, duration: classDetail.duration, transcript: classDetail.transcript ?? undefined, createdAt: classDetail.createdAt });
  }, [classDetail, title]);

  const tabsToShow = readingMode ? ['transcript'] as const : (['summary', 'transcript', 'tasks', 'alerts'] as const);

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </TouchableOpacity>
          <Text numberOfLines={1} style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>
          <View style={styles.headerBtn} />
        </View>
        <View style={styles.loadingContainer}>
          <Skeleton width="80%" height={20} borderRadius={6} />
          <Skeleton width="60%" height={14} borderRadius={6} style={{ marginTop: 8 }} />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      </SafeAreaView>
    );
  }

  if (!classDetail) return null;

  const progressRatio = playbackDuration > 0 ? playbackPosition / playbackDuration : 0;
  const activeBarsCount = Math.floor(progressRatio * WAVEFORM_HEIGHTS.length);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <View style={styles.responsiveContainer}>

        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => readingMode ? setReadingMode(false) : navigation.goBack()} style={styles.headerBtn} activeOpacity={0.7}>
            <Ionicons name={readingMode ? 'close' : 'chevron-back'} size={22} color={colors.text} />
          </TouchableOpacity>
          <Text numberOfLines={1} style={[styles.headerTitle, { color: colors.text }]}>{displayTitle}</Text>
          <TouchableOpacity onPress={() => setReadingMode(!readingMode)} style={styles.headerBtn} activeOpacity={0.7}>
            <Ionicons name={readingMode ? 'document-text-outline' : 'book-outline'} size={20} color={colors.accent} />
          </TouchableOpacity>
        </View>

        <ScrollView
          ref={contentScrollRef}
          contentContainerStyle={[styles.scrollContent, readingMode && { paddingTop: 0 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchClassDetail(true)} tintColor={colors.accent} />}
        >
          {isProcessing && !readingMode && (
            <View style={[styles.pipelineCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
              <View style={styles.processingHeader}>
                <ActivityIndicator size="small" color={colors.accent} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={[styles.processingTitle, { color: colors.text }]}>
                    {isTranscribing ? 'Transcribiendo audio...' : 'Procesando clase...'}
                  </Text>
                  <Text style={[styles.processingSub, { color: colors.textMuted }]}>La IA está analizando tu grabación</Text>
                </View>
              </View>
              <View style={styles.pipelineRow}>
                {PROCESSING_STEPS.map((step, i) => {
                  const stepIdx = isTranscribing ? 1 : 0;
                  const isDone = i < stepIdx;
                  const isActive = i === stepIdx;
                  return (
                    <React.Fragment key={step.key}>
                      <View style={styles.pipelineStep}>
                        <View style={[
                          styles.pipelineCircle,
                          {
                            backgroundColor: isDone
                              ? colors.accent
                              : isActive
                                ? 'transparent'
                                : isDark ? '#1e1e2e' : '#f5f5f5',
                            borderColor: isDone
                              ? colors.accent
                              : isActive
                                ? colors.accent
                                : isDark ? '#333' : '#ddd',
                          }
                        ]}>
                          {isDone ? (
                            <Ionicons name="checkmark" size={16} color="#fff" />
                          ) : isActive ? (
                            <ActivityIndicator size={14} color={colors.accent} />
                          ) : (
                            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textMuted }}>{i + 1}</Text>
                          )}
                        </View>
                        <Text style={[styles.pipelineLabel, { color: isDone || isActive ? colors.text : colors.textMuted }]} numberOfLines={1}>
                          {step.label}
                        </Text>
                      </View>
                      {i < PROCESSING_STEPS.length - 1 && (
                        <View style={[styles.pipelineConnector, { backgroundColor: isDone ? colors.accent : isDark ? '#333' : '#ddd' }]} />
                      )}
                    </React.Fragment>
                  );
                })}
              </View>
            </View>
          )}

          {hasTranscriptError && !readingMode && (
            <View style={[styles.errorCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
              <View style={[styles.errorIconCircle, { backgroundColor: colors.error + '15' }]}>
                <Ionicons name="alert-circle-outline" size={32} color={colors.error} />
              </View>
              <Text style={[styles.errorTitle, { color: colors.error }]}>Error en la transcripción</Text>
              <Text style={[styles.errorSub, { color: colors.textMuted }]}>El audio puede no contener voz detectable o hubo un error en el procesamiento.</Text>
              <PressableScale onPress={retryLoad}>
                <View style={[styles.retryBtn, { backgroundColor: colors.accent }]}>
                  <Ionicons name="refresh" size={16} color={colors.textAccent} />
                  <Text style={[styles.retryBtnText, { color: colors.textAccent }]}>Reintentar</Text>
                </View>
              </PressableScale>
            </View>
          )}

          {!readingMode && classDetail.audioUrl && (
            <View style={[styles.playerCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
              <View style={styles.playerTopRow}>
                <View style={[styles.playerIconCircle, { backgroundColor: colors.accent + '18' }]}>
                  <Ionicons name="musical-notes-outline" size={18} color={colors.accent} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text numberOfLines={1} style={[styles.playerTitle, { color: colors.text }]}>Grabación de Audio</Text>
                  <Text style={[styles.playerMeta, { color: colors.textMuted }]}>{classDetail.date} · {classDetail.duration}</Text>
                </View>
              </View>

              <View style={styles.waveformContainer}>
                {WAVEFORM_HEIGHTS.map((h, i) => (
                  <View key={i} style={[styles.waveformBar, { height: h, backgroundColor: i < activeBarsCount ? colors.accent : (isDark ? '#2a2a2a' : '#e8e8e8') }]} />
                ))}
              </View>

              <View style={styles.timeRow}>
                <Text style={[styles.timeText, { color: colors.textMuted }]}>{formatAudioTime(playbackPosition)}</Text>
                <Text style={[styles.timeText, { color: colors.textMuted }]}>-{playbackDuration > 0 ? formatAudioTime(playbackDuration - playbackPosition) : classDetail.duration}</Text>
              </View>

              <View style={styles.controlsRow}>
                <PressableScale onPress={() => skipAudio('backward')}>
                  <View style={[styles.skipBtn, { backgroundColor: isDark ? '#2a2a2a' : '#f0f0f0', borderColor: colors.border }]}>
                    <Ionicons name="play-back" size={18} color={colors.text} />
                  </View>
                </PressableScale>
                {isAudioLoading ? (
                  <ActivityIndicator size="large" color={colors.accent} style={styles.playBtnLoader} />
                ) : (
                  <PressableScale scaleTo={0.93} onPress={handlePlayPause}>
                    <View style={[styles.playBtn, { backgroundColor: colors.accent, shadowColor: colors.accent }]}>
                      <Ionicons name={isPlaying ? 'pause' : 'play'} size={26} color="#121212" />
                    </View>
                  </PressableScale>
                )}
                <PressableScale onPress={() => skipAudio('forward')}>
                  <View style={[styles.skipBtn, { backgroundColor: isDark ? '#2a2a2a' : '#f0f0f0', borderColor: colors.border }]}>
                    <Ionicons name="play-forward" size={18} color={colors.text} />
                  </View>
                </PressableScale>
              </View>
            </View>
          )}

          {!readingMode && classDetail.status === 'Listo' && classDetail.transcript && (
            <Animated.View style={{ opacity: fadeAnim }}>
              <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
                <View style={styles.heroTop}>
                  <View style={styles.heroTitleBlock}>
                    <Ionicons name="book" size={20} color={colors.accent} />
                    <Text style={[styles.heroTitle, { color: colors.text }]} numberOfLines={2}>{displayTitle}</Text>
                  </View>
                  <View style={[styles.heroDurationChip, { backgroundColor: colors.accent + '15', borderColor: colors.accent + '30' }]}>
                    <Text style={[styles.heroDurationText, { color: colors.accent }]}>{classDetail.duration}</Text>
                  </View>
                </View>
                {displaySubtitle ? (
                  <Text style={[styles.heroSubtitle, { color: colors.textMuted }]} numberOfLines={1}>{displaySubtitle}</Text>
                ) : null}
                <View style={[styles.heroDivider, { backgroundColor: colors.border }]} />
                <View style={styles.statsGrid}>
                  {[
                    { icon: 'time-outline' as const, value: classDetail.duration, label: 'Duración', color: '#4A90D9' },
                    { icon: 'document-text-outline' as const, value: `${wordCount}`, label: 'Palabras', color: '#7B61FF' },
                    { icon: 'book-outline' as const, value: readingTime, label: 'Lectura', color: '#FF9F43' },
                    { icon: 'checkmark-circle-outline' as const, value: classDetail.status === 'Listo' ? 'Listo' : 'Procesando', label: 'Estado', color: '#2ED573' },
                  ].map((stat, i) => (
                    <View key={i} style={styles.statItem}>
                      <View style={[styles.statIconCircle, { backgroundColor: stat.color + '15' }]}>
                        <Ionicons name={stat.icon} size={16} color={stat.color} />
                      </View>
                      <Text style={[styles.statValue, { color: colors.text }]} numberOfLines={1}>{stat.value}</Text>
                      <Text style={[styles.statLabel, { color: colors.textMuted }]}>{stat.label}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </Animated.View>
          )}

          {!isProcessing && !readingMode && (
            <View style={[styles.tabsBar, { backgroundColor: isDark ? '#1a1a2e' : '#f2f2f7', borderColor: colors.borderCard }]}>
              {tabsToShow.map(tab => (
                <PressableScale key={tab} onPress={() => setActiveTab(tab)}>
                  <View style={[styles.tabBtn, activeTab === tab && { backgroundColor: colors.card, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: isDark ? 0.3 : 0.08, shadowRadius: 3, elevation: 2 }]}>
                    <Text style={[styles.tabLabel, { color: colors.textMuted }, activeTab === tab && { color: colors.accent, fontWeight: '700' }]}>
                      {tab === 'summary' ? (userRole === 'company' ? 'Minuta' : 'Resumen') :
                       tab === 'transcript' ? 'Transcripción' :
                       tab === 'tasks' ? (userRole === 'company' ? 'Compromisos' : 'Tareas') :
                       (userRole === 'company' ? 'Acuerdos' : 'Alertas')}
                    </Text>
                    {activeTab === tab && <View style={[styles.tabIndicator, { backgroundColor: colors.accent }]} />}
                  </View>
                </PressableScale>
              ))}
            </View>
          )}

          {(readingMode || activeTab === 'summary') && classDetail.summary && (
            <View style={[styles.contentCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
              {userRole === 'company' && classDetail.meetingMinutes && (
                <View style={{ marginBottom: 20 }}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>Acta de la Reunión</Text>
                  <Text style={[styles.bodyText, { color: colors.text, fontStyle: 'italic' }]}>{classDetail.meetingMinutes}</Text>
                  <View style={[styles.divider, { backgroundColor: colors.border }]} />
                </View>
              )}
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {userRole === 'company' ? 'Resumen de la Sesión' : 'Resumen Inteligente'}
              </Text>
              <Text style={[styles.bodyText, { color: colors.text }]}>{classDetail.summary}</Text>
            </View>
          )}

          {(readingMode || activeTab === 'summary') && !classDetail.summary && (
            <EmptyState icon="document-text-outline" title="Sin resumen" subtitle="El resumen aún se está generando" />
          )}

          {(readingMode || activeTab === 'transcript') && (
            <View style={[styles.contentCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
              <View style={styles.toolbar}>
                <PressableScale onPress={() => setSearchVisible(!searchVisible)}>
                  <View style={[styles.toolbarBtn, { backgroundColor: isDark ? '#2a2a2a' : '#f0f0f0', borderColor: colors.border }]}>
                    <Ionicons name={searchVisible ? 'close' : 'search'} size={14} color={colors.accent} />
                  </View>
                </PressableScale>
                <PressableScale onPress={handleCopyTranscript}>
                  <View style={[styles.toolbarBtn, { backgroundColor: isDark ? '#2a2a2a' : '#f0f0f0', borderColor: colors.border }]}>
                    <Ionicons name="copy-outline" size={14} color={colors.accent} />
                  </View>
                </PressableScale>
                <PressableScale onPress={handleDownloadTranscript}>
                  <View style={[styles.toolbarBtn, { backgroundColor: isDark ? '#2a2a2a' : '#f0f0f0', borderColor: colors.border }]}>
                    <Ionicons name="download-outline" size={14} color={colors.accent} />
                  </View>
                </PressableScale>
                <PressableScale onPress={handleShareTranscript}>
                  <View style={[styles.toolbarBtn, { backgroundColor: isDark ? '#2a2a2a' : '#f0f0f0', borderColor: colors.border }]}>
                    <Ionicons name="share-outline" size={14} color={colors.accent} />
                  </View>
                </PressableScale>
              </View>

              {searchVisible && (
                <View style={[styles.searchBar, { backgroundColor: isDark ? '#1e1e2e' : '#f8f9fa', borderColor: colors.border }]}>
                  <Ionicons name="search" size={14} color={colors.textMuted} />
                  <TextInput
                    style={[styles.searchInput, { color: colors.text }]}
                    placeholder="Buscar palabra..."
                    placeholderTextColor={colors.textMuted}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  {searchQuery.length > 0 && (
                    <View style={styles.searchInfo}>
                      <Text style={[styles.searchCount, { color: colors.textMuted }]}>{matchCount} coincidencia{matchCount !== 1 ? 's' : ''}</Text>
                      <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
                        <Ionicons name="close-circle" size={14} color={colors.textMuted} />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}

              <View style={[styles.divider, { backgroundColor: colors.border, marginBottom: 16 }]} />

              {classDetail.transcript ? (
                <View style={styles.transcriptScrollOuter}>
                  <ScrollView style={styles.transcriptScrollInner} nestedScrollEnabled showsVerticalScrollIndicator={true}>
                    {parsedParagraphs.map((para, index) => (
                      <View key={index} style={[styles.paragraphBlock, { borderLeftColor: para.speaker ? colors.accent + '40' : 'transparent' }]}>
                        {para.speaker && (
                          <View style={styles.paragraphHeader}>
                            <View style={[styles.speakerDot, { backgroundColor: colors.accent }]} />
                            <Text style={[styles.speakerName, { color: colors.accent }]}>{para.speaker}</Text>
                            {para.timestamp && (
                              <View style={[styles.timestampChip, { backgroundColor: isDark ? '#2a2a2a' : '#f0f0f0', borderColor: colors.border }]}>
                                <Text style={[styles.timestampText, { color: colors.textMuted }]}>{para.timestamp}</Text>
                              </View>
                            )}
                          </View>
                        )}
                        <Text style={[styles.paragraphText, { color: colors.text }]} selectable>
                          {searchQuery.trim() ? highlightSearch(para.text, searchQuery) : para.text}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              ) : isTranscribing ? (
                <View style={styles.transcriptLoading}>
                  <ActivityIndicator size="large" color={colors.accent} />
                  <Text style={[styles.transcriptLoadingText, { color: colors.text }]}>Transcribiendo audio...</Text>
                  <Text style={[styles.transcriptLoadingSub, { color: colors.textMuted }]}>Esto puede tomar unos segundos</Text>
                </View>
              ) : hasTranscriptError ? (
                <View style={styles.transcriptLoading}>
                  <Ionicons name="alert-circle-outline" size={36} color={colors.error} />
                  <Text style={[styles.transcriptLoadingText, { color: colors.error }]}>Error en la transcripción</Text>
                  <TouchableOpacity style={[styles.retryBtn, { backgroundColor: colors.accent, marginTop: 12 }]} onPress={retryLoad} activeOpacity={0.8}>
                    <Text style={[styles.retryBtnText, { color: colors.textAccent }]}>Reintentar</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <EmptyState icon="document-text-outline" title="Sin transcripción" subtitle="La transcripción aparecerá cuando la IA termine de procesar" />
              )}
            </View>
          )}

          {!readingMode && activeTab === 'tasks' && (
            <View style={[styles.contentCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {userRole === 'company' ? 'Compromisos de Reunión' : 'Tareas Detectadas por IA'}
              </Text>
              {classDetail.tasks.length === 0 ? (
                <EmptyState icon="checkmark-done-circle-outline" title="Sin tareas detectadas" subtitle="No se encontraron tareas en esta grabación" />
              ) : (
                classDetail.tasks.map(task => (
                  <PressableScale key={task.id} onPress={() => toggleDetectedTask(task.id, task.isCompleted)}>
                    <View style={[styles.taskRow, { borderBottomColor: colors.border }]}>
                      <View style={[styles.taskCheckbox, { borderColor: colors.textMuted }, task.isCompleted && { backgroundColor: colors.accent, borderColor: colors.accent }]}>
                        {task.isCompleted && <Ionicons name="checkmark" size={12} color={isDark ? '#121212' : '#FFFFFF'} />}
                      </View>
                      <Text style={[styles.taskText, { color: colors.text }, task.isCompleted && { textDecorationLine: 'line-through', color: colors.textMuted }]}>{task.title}</Text>
                      <Text style={[styles.taskDue, { color: colors.textMuted }]}>{task.dueDate}</Text>
                    </View>
                  </PressableScale>
                ))
              )}
            </View>
          )}

          {!readingMode && activeTab === 'alerts' && (
            <View style={[styles.contentCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {userRole === 'company' ? 'Puntos Clave' : 'Compromisos y Notas IA'}
              </Text>
              {classDetail.reminders.length === 0 ? (
                <EmptyState icon="information-circle-outline" title="Sin recordatorios" subtitle="No hay notas adicionales para esta sesión" />
              ) : (
                classDetail.reminders.map(alert => {
                  const alertColor = alert.type === 'urgent' ? colors.error : alert.type === 'warning' ? '#FFA000' : colors.accent;
                  return (
                    <View key={alert.id} style={[styles.alertItem, { backgroundColor: isDark ? '#1e1e2e' : '#f8f9fa', borderLeftColor: alertColor, borderLeftWidth: 3 }]}>
                      <View style={[styles.alertIconCircle, { backgroundColor: alertColor + '18' }]}>
                        <Ionicons name={alert.type === 'urgent' ? 'alert-circle' : alert.type === 'warning' ? 'warning-outline' : 'information-circle-outline'} size={18} color={alertColor} />
                      </View>
                      <Text style={[styles.alertText, { color: colors.text }]}>{alert.text}</Text>
                    </View>
                  );
                })
              )}
            </View>
          )}

          {!readingMode && classDetail.keywords && classDetail.keywords.length > 0 && (
            <View style={[styles.contentCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Conceptos Clave</Text>
              <View style={styles.keywordsRow}>
                {classDetail.keywords.map((kw, i) => (
                  <View key={i} style={[styles.keywordChip, { backgroundColor: colors.accent + '12', borderColor: colors.accent + '25' }]}>
                    <Text style={[styles.keywordText, { color: colors.accent }]}>{kw}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const SkeletonCard: React.FC = () => (
  <View style={{ marginHorizontal: 16, marginTop: 12 }}>
    <Skeleton width="100%" height={100} borderRadius={16} />
  </View>
);

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  responsiveContainer: { flex: 1, width: '100%', maxWidth: 900, alignSelf: 'center' },
  loadingContainer: { flex: 1, padding: 16, gap: 4 },

  headerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 12 },
  headerBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '700', letterSpacing: -0.3 },

  scrollContent: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40 },

  pipelineCard: { padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 12 },
  processingHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  processingTitle: { fontSize: 15, fontWeight: '700' },
  processingSub: { fontSize: 12, marginTop: 2, color: '#888' },
  pipelineRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  pipelineStep: { alignItems: 'center', flex: 1 },
  pipelineCircle: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, justifyContent: 'center', alignItems: 'center' },
  pipelineConnector: { height: 2, flex: 0.5, marginTop: 18, marginHorizontal: -2, borderRadius: 1 },
  pipelineLabel: { fontSize: 10, fontWeight: '600', marginTop: 6, textAlign: 'center' },

  errorCard: { padding: 28, borderRadius: 16, borderWidth: 1, marginBottom: 12, alignItems: 'center' },
  errorIconCircle: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  errorTitle: { fontSize: 17, fontWeight: '700', marginTop: 4 },
  errorSub: { fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  retryBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 22, paddingVertical: 11, borderRadius: 22, gap: 6, marginTop: 18 },
  retryBtnText: { fontSize: 13, fontWeight: '700' },

  playerCard: { borderRadius: 16, borderWidth: 1, padding: 18, marginBottom: 12 },
  playerTopRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  playerIconCircle: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  playerTitle: { fontSize: 15, fontWeight: '700' },
  playerMeta: { fontSize: 12, marginTop: 2 },
  waveformContainer: { flexDirection: 'row', height: 56, alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, marginVertical: 10 },
  waveformBar: { width: 3.5, borderRadius: 2, minHeight: 4 },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  timeText: { fontSize: 11, fontVariant: ['tabular-nums'] },
  controlsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 10, gap: 24 },
  skipBtn: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  playBtn: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 8, elevation: 8 },
  playBtnLoader: { width: 60, height: 60 },

  heroCard: { padding: 20, borderRadius: 16, borderWidth: 1, marginBottom: 12 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroTitleBlock: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 10, marginRight: 12 },
  heroTitle: { fontSize: 16, fontWeight: '700', flex: 1, lineHeight: 22 },
  heroDurationChip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, borderWidth: 1 },
  heroDurationText: { fontSize: 12, fontWeight: '700' },
  heroSubtitle: { fontSize: 13, marginTop: 8, marginLeft: 30 },
  heroDivider: { height: 1, marginVertical: 16 },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 4 },
  statItem: { alignItems: 'center', gap: 6, minWidth: 60 },
  statIconCircle: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  statValue: { fontSize: 13, fontWeight: '700' },
  statLabel: { fontSize: 10, fontWeight: '500' },

  tabsBar: { flexDirection: 'row', marginBottom: 12, padding: 4, borderRadius: 12, borderWidth: 1 },
  tabBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10, position: 'relative' },
  tabLabel: { fontSize: 12, fontWeight: '600' },
  tabIndicator: { position: 'absolute', bottom: 0, width: 24, height: 2.5, borderRadius: 1.25 },

  contentCard: { padding: 20, borderRadius: 14, borderWidth: 1, marginBottom: 8 },

  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12, letterSpacing: -0.2 },
  bodyText: { fontSize: 15, lineHeight: 26, fontWeight: '400' },
  divider: { height: 1, marginVertical: 16 },

  toolbar: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  toolbarBtn: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },

  searchBar: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 14, gap: 10 },
  searchInput: { flex: 1, fontSize: 15, padding: 0 },
  searchInfo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  searchCount: { fontSize: 11, fontWeight: '600' },

  transcriptScrollOuter: { maxHeight: 420 },
  transcriptScrollInner: {},

  paragraphBlock: { marginBottom: 24, paddingBottom: 20, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(128,128,128,0.15)', borderLeftWidth: 2, borderLeftColor: 'transparent', paddingLeft: 12 },
  paragraphHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 },
  speakerDot: { width: 7, height: 7, borderRadius: 3.5 },
  speakerName: { fontSize: 13, fontWeight: '700' },
  timestampChip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, borderWidth: 1 },
  timestampText: { fontSize: 11, fontWeight: '500', fontVariant: ['tabular-nums'] },
  paragraphText: { fontSize: 15, lineHeight: 26, fontWeight: '400', marginLeft: 14 },

  transcriptLoading: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  transcriptLoadingText: { fontSize: 15, fontWeight: '600' },
  transcriptLoadingSub: { fontSize: 13 },

  taskRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5 },
  taskCheckbox: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  taskText: { fontSize: 14, fontWeight: '500', flex: 1 },
  taskDue: { fontSize: 11, fontWeight: '500', marginLeft: 8 },

  alertItem: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, padding: 14, marginVertical: 6 },
  alertIconCircle: { width: 34, height: 34, borderRadius: 17, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  alertText: { flex: 1, fontSize: 14, lineHeight: 20 },

  keywordsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  keywordChip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 16, borderWidth: 1 },
  keywordText: { fontSize: 12, fontWeight: '600' },
});
