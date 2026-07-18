import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { Audio } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { RootStackScreenProps } from '../navigation/types';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/Card';
import { classService, taskService } from '../services/api';

// Waveform heights mock for visual display
const WAVEFORM_HEIGHTS = [
  15, 30, 20, 45, 10, 25, 40, 60, 35, 20, 50, 45, 30, 15, 40, 55, 30, 25, 45, 60, 35, 10, 30, 50, 40, 25, 45, 15, 30, 55, 40, 20, 35, 50, 25
];

interface TaskDetailType {
  id: string;
  title: string;
  isCompleted: boolean;
  isUrgent: boolean;
  dueDate: string;
}

interface ReminderDetailType {
  id: string;
  text: string;
  type: string;
}

interface ClassDetailType {
  id: string;
  title: string;
  audioUrl: string | null;
  status: string;
  duration: string;
  date: string;
  transcript: string | null;
  summary: string | null;
  meetingMinutes: string | null;
  tasks: TaskDetailType[];
  reminders: ReminderDetailType[];
}

const DEMO_CLASS_DATA_STUDENT: ClassDetailType = {
  id: 'demo',
  title: 'Clase Demo: Redes Neuronales Avanzadas',
  audioUrl: null,
  status: 'Listo',
  duration: '12m 45s',
  date: 'Hoy, 10:30 AM',
  transcript: `Profesor (00:02): Bienvenidos a la clase de Inteligencia Artificial. Hoy hablaremos de Redes Neuronales Convolucionales y su aplicación en la visión artificial. ¿Alguien recuerda cuál es la función principal de una capa convolucional?

Estudiante 1 (00:45): Creo que sirve para extraer características visuales de la imagen, como bordes, texturas y formas básicas a través de filtros.

Profesor (00:58): Excelente. Así es. Los filtros se deslizan por la imagen multiplicando los píxeles. Luego aplicamos la función de activación ReLU para introducir no linealidad, seguido de Max Pooling para reducir la dimensionalidad espacial.

Estudiante 2 (01:25): ¿La reducción de tamaño con Max Pooling hace que perdamos demasiada información?

Profesor (01:38): Buena pregunta. Sí, se pierde información espacial fina, pero ayuda a que la red sea invariante a pequeñas traslaciones y reduce el costo computacional drásticamente. Recuerden que para el laboratorio del próximo viernes deben implementar su propia arquitectura en PyTorch.

Estudiante 1 (02:10): Entendido. ¿Hay algún límite en la cantidad de capas que podemos usar?

Profesor (02:22): Depende del hardware. Con más capas se pueden aprender características más complejas, pero aumenta el riesgo de sobreajuste y desvanecimiento del gradiente. Estudien la arquitectura ResNet y cómo las conexiones residuales solucionan este problema.`,
  summary: `### Conceptos Clave
• **Redes Neuronales Convolucionales (CNNs)**: Diseñadas especialmente para procesar cuadrículas de datos como imágenes.
• **Capas Convolucionales**: Utilizan filtros (kernels) matemáticos para extraer mapas de características (bordes, formas).
• **Función ReLU**: Agrega no linealidad eliminando valores negativos ($f(x) = \\max(0, x)$).
• **Max Pooling**: Reduce el tamaño del mapa de características conservando solo los valores máximos locales. Ayuda a evitar el sobreajuste.
• **Conexiones Residuales (ResNet)**: Introducen atajos para que el gradiente fluya directamente, resolviendo el desvanecimiento de gradientes en redes profundas.`,
  meetingMinutes: null,
  tasks: [
    { id: 'dt1', title: 'Estudiar arquitectura ResNet y conexiones residuales', isCompleted: false, isUrgent: true, dueDate: 'Próxima' },
    { id: 'dt2', title: 'Implementar arquitectura CNN en PyTorch para el laboratorio', isCompleted: false, isUrgent: true, dueDate: 'Viernes' },
    { id: 'dt3', title: 'Repasar conceptos de normalización y optimización de bases de datos', isCompleted: true, isUrgent: false, dueDate: 'Completado' },
  ],
  reminders: [
    { id: 'dr1', text: 'Examen parcial de inteligencia artificial programado para el 22 de abril.', type: 'warning' },
    { id: 'dr2', text: 'Subir entregable del laboratorio de CNNs antes de la medianoche del viernes.', type: 'urgent' },
    { id: 'dr3', text: 'La arquitectura ResNet utiliza saltos de capa para evitar desvanecimiento del gradiente.', type: 'info' },
  ]
};

const DEMO_CLASS_DATA_COMPANY: ClassDetailType = {
  id: 'demo',
  title: 'Demo: Reunión Técnica Integración ESP32',
  audioUrl: null,
  status: 'Listo',
  duration: '10m 15s',
  date: 'Hoy, 09:15 AM',
  transcript: `Moderador (00:03): Buenos días equipo. Iniciamos la sesión semanal de desarrollo. Revisemos el estado de la integración con el ESP32 y el pipeline de transcripción. ¿Cómo va el firmware, Carlos?

Carlos (00:35): Hola a todos. Ya logramos que el ESP32 grabe en buffer circular de 16kHz y envíe el audio por WebSockets al backend de forma estable. La latencia promedio de transmisión es de 120ms.

Moderador (00:58): Excelente avance. Diana, ¿cómo va el servicio de procesamiento de IA?

Diana (01:10): Ya integré Whisper para la transcripción y el modelo de lenguaje para extraer compromisos y resúmenes. Los archivos se están guardando en el servidor local. Sin embargo, para audios largos de más de 30 minutos, la API de OpenAI a veces responde lento.

Moderador (01:40): Entendido. Debemos implementar una cola de mensajería asíncrona para que no bloquee el hilo principal. Carlos, asume la tarea de configurar Redis Queue para esto. Diana, optimiza el prompt para reducir el tiempo de respuesta. Necesitamos esto listo para la demo del próximo viernes.

Carlos (02:10): De acuerdo, me encargo de Redis esta tarde.

Diana (02:20): Sí, trabajaré en acortar el prompt y probaré con GPT-4o-mini para acelerar el procesamiento.`,
  summary: `### Puntos Principales de la Sesión
• **Integración del ESP32**: El firmware IoT transmite audio a 16kHz de manera estable vía WebSockets con baja latencia (120ms).
• **Pipeline de Inteligencia Artificial**: Se completó la integración de Whisper y GPT para la transcripción y generación de minutas automáticas.
• **Cuellos de Botella**: Identificado retraso de procesamiento en grabaciones extensas (>30 minutos).
• **Mitigaciones Propuestas**: Implementar colas asíncronas con Redis Queue y cambiar al modelo optimizado GPT-4o-mini para mayor velocidad.`,
  meetingMinutes: `El equipo revisó el estado del firmware ESP32 y la sincronización con el backend. Se demostró la transmisión exitosa de audio digital en tiempo real con baja latencia. Se acordó resolver el cuello de botella en grabaciones extensas migrando a un procesamiento asíncrono basado en colas.`,
  tasks: [
    { id: 'dt1', title: 'Configurar Redis Queue para el procesamiento asíncrono de audio (Carlos)', isCompleted: false, isUrgent: true, dueDate: 'Hoy' },
    { id: 'dt2', title: 'Optimizar prompt de análisis de IA y evaluar GPT-4o-mini (Diana)', isCompleted: false, isUrgent: true, dueDate: 'Viernes' },
    { id: 'dt3', title: 'Probar streaming de audio desde firmware ESP32 a Spring Boot', isCompleted: true, isUrgent: false, dueDate: 'Completado' },
  ],
  reminders: [
    { id: 'dr1', text: 'Demo comercial programada para el próximo viernes a las 10:00 AM.', type: 'warning' },
    { id: 'dr2', text: 'Optimizar la respuesta de la IA en audios extensos para evitar timeouts en clientes.', type: 'urgent' },
    { id: 'dr3', text: 'El ESP32 opera en la banda de 2.4 GHz; asegurar cobertura Wi-Fi adecuada durante el despliegue.', type: 'info' },
  ]
};

export const ClassDetailScreen: React.FC<RootStackScreenProps<'ClassDetail'>> = ({ route, navigation }) => {
  const { classId, title } = route.params;
  const { colors, isDark } = useTheme();
  const { userRole } = useAuth();
  
  const [classDetail, setClassDetail] = useState<ClassDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [activeTab, setActiveTab] = useState<'summary' | 'transcript' | 'tasks' | 'alerts'>('summary');
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);
  const [isAudioLoading, setIsAudioLoading] = useState(false);

  // Cargar datos de la clase desde el backend
  const fetchClassDetail = async () => {
    if (classId === 'demo') {
      const demoData = userRole === 'company' ? DEMO_CLASS_DATA_COMPANY : DEMO_CLASS_DATA_STUDENT;
      setClassDetail(demoData);
      setLoading(false);
      return;
    }
    try {
      const data = await classService.getClassDetail(classId);
      setClassDetail(data);
    } catch (error) {
      console.error('Error al recuperar detalles de la clase:', error);
      Alert.alert('Error', 'No pudimos descargar el análisis de la clase.');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClassDetail();
  }, [classId]);

  // Alternar estado de una tarea detectada por IA en la clase
  const toggleDetectedTask = async (taskId: string, currentCompleted: boolean) => {
    try {
      // Optimistic update
      if (classDetail) {
        setClassDetail({
          ...classDetail,
          tasks: classDetail.tasks.map((t) =>
            t.id === taskId ? { ...t, isCompleted: !currentCompleted } : t
          ),
        });
      }

      if (classId !== 'demo') {
        await taskService.toggleTaskStatus(taskId, !currentCompleted);
      }
    } catch (error) {
      console.error('Error al actualizar tarea de clase:', error);
      // Revertir en caso de error
      fetchClassDetail();
    }
  };

  // Cargar audio falso (o URL) al montar y liberar al desmontar
  useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync().catch(() => {});
      }
    };
  }, [sound]);

  const handlePlayPause = async () => {
    if (!classDetail) return;

    if (sound) {
      try {
        if (isPlaying) {
          await sound.pauseAsync();
          setIsPlaying(false);
        } else {
          await sound.playAsync();
          setIsPlaying(true);
        }
      } catch (error) {
        console.error('Error al pausar/reproducir:', error);
      }
      return;
    }

    setIsAudioLoading(true);
    try {
      // Determinar la URL completa de reproducción del audio
      let audioUri = classDetail.audioUrl || 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';
      
      if (classDetail.audioUrl && !classDetail.audioUrl.startsWith('http')) {
        const serverRoot = Platform.OS === 'web'
          ? 'http://localhost:5000'
          : (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api').replace('/api', '');
        audioUri = `${serverRoot}${classDetail.audioUrl}`;
      }

      console.log(`[REPRODUCTOR]: Cargando audio de clase desde: ${audioUri}`);

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: audioUri },
        { shouldPlay: true },
        onPlaybackStatusUpdate
      );
      setSound(newSound);
      setIsPlaying(true);
    } catch (error) {
      console.error('Error al cargar el audio:', error);
      Alert.alert('Error de Reproductor', 'No se pudo cargar la pista de audio o la grabación ya fue limpiada del servidor.');
    } finally {
      setIsAudioLoading(false);
    }
  };

  // Monitorear el progreso de la reproducción
  const onPlaybackStatusUpdate = (status: any) => {
    if (status.isLoaded) {
      setPlaybackPosition(status.positionMillis);
      setPlaybackDuration(status.durationMillis);
      if (status.didJustFinish) {
        setIsPlaying(false);
        setPlaybackPosition(0);
      }
    }
  };

  // Retroceder o adelantar 10 segundos
  const skipAudio = async (direction: 'forward' | 'backward') => {
    if (!sound) return;
    try {
      const skipAmount = 10000; // 10s en milisegundos
      const newPosition = direction === 'forward' 
        ? Math.min(playbackPosition + skipAmount, playbackDuration)
        : Math.max(playbackPosition - skipAmount, 0);
      
      await sound.setPositionAsync(newPosition);
      setPlaybackPosition(newPosition);
    } catch (error) {
      console.error('Error al desplazar audio:', error);
    }
  };

  const formatAudioTime = (millis: number) => {
    const totalSeconds = Math.floor(millis / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const displaySeconds = seconds < 10 ? `0${seconds}` : `${seconds}`;
    return `${minutes}:${displaySeconds}`;
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={[styles.loaderText, { color: colors.textMuted }]}>Cargando resumen inteligente...</Text>
      </SafeAreaView>
    );
  }

  if (!classDetail) return null;

  const progressRatio = playbackDuration > 0 ? playbackPosition / playbackDuration : 0;
  const activeBarsCount = Math.floor(progressRatio * WAVEFORM_HEIGHTS.length);

  const renderTranscriptParagraphs = (transcript: string | null) => {
    if (!transcript) return null;
    return transcript.split('\n\n').map((para, index) => {
      const match = para.match(/^([^:\(]+)\s*\(([^)]+)\):(.*)$/s);
      if (match) {
        const [, speaker, time, speech] = match;
        return (
          <View key={index} style={styles.transcriptParagraph}>
            <Text style={[styles.transcriptSpeaker, { color: colors.accent }]}>
              {speaker.trim()} <Text style={[styles.transcriptTime, { color: colors.textMuted }]}>({time.trim()})</Text>
            </Text>
            <Text style={[styles.transcriptSpeech, { color: colors.text }]}>
              {speech.trim()}
            </Text>
          </View>
        );
      }
      return (
        <Text key={index} style={[styles.summaryText, { color: colors.text, marginBottom: 12 }]}>
          {para}
        </Text>
      );
    });
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <View style={styles.responsiveContainer}>
        {/* Dynamic Spotify Audio Player Component */}
      <Card variant="gradient" style={styles.playerCard}>
        <View style={styles.playerTopRow}>
          <Ionicons name="musical-note-outline" size={24} color={colors.accent} />
          <View style={styles.playerMeta}>
            <Text numberOfLines={1} style={[styles.playerClassTitle, { color: colors.text }]}>
              Grabación
            </Text>
            <Text style={[styles.playerClassMeta, { color: colors.textMuted }]}>
              {title} · {classDetail.date}
            </Text>
          </View>
        </View>

        {/* Custom Sound Waveform visualization */}
        <View style={styles.waveformContainer}>
          {WAVEFORM_HEIGHTS.map((h, index) => (
            <View
              key={index}
              style={[
                styles.waveformBar,
                {
                  height: h,
                  backgroundColor: index < activeBarsCount ? colors.accent : colors.borderCard,
                },
              ]}
            />
          ))}
        </View>

        {/* Dynamic progress bar metrics */}
        <View style={styles.progressContainer}>
          <View style={styles.timeLabelRow}>
            <Text style={[styles.timeLabelText, { color: colors.textMuted }]}>{formatAudioTime(playbackPosition)}</Text>
            <Text style={[styles.timeLabelText, { color: colors.textMuted }]}>
              -{playbackDuration > 0 ? formatAudioTime(playbackDuration - playbackPosition) : classDetail.duration}
            </Text>
          </View>
        </View>

        {/* Action Controls */}
        <View style={styles.playerControls}>
          <TouchableOpacity onPress={() => skipAudio('backward')} activeOpacity={0.7} style={[styles.controlSubBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="play-back" size={18} color={colors.text} />
          </TouchableOpacity>

          {isAudioLoading ? (
            <ActivityIndicator size="large" color={colors.accent} style={styles.playLoader} />
          ) : (
            <TouchableOpacity onPress={handlePlayPause} activeOpacity={0.8} style={[styles.playPauseBtn, { backgroundColor: colors.accent }]}>
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={24} color="#121212" />
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={() => skipAudio('forward')} activeOpacity={0.7} style={[styles.controlSubBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Ionicons name="play-forward" size={18} color={colors.text} />
          </TouchableOpacity>
        </View>
      </Card>

      {/* Tabs segment buttons */}
      <View style={[styles.tabsContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TouchableOpacity
          onPress={() => setActiveTab('summary')}
          style={[styles.tabButton, activeTab === 'summary' && { backgroundColor: isDark ? '#282828' : '#E9ECEF' }]}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabButtonText, { color: colors.textMuted }, activeTab === 'summary' && { color: colors.accent }]}>
            {userRole === 'company' ? 'Minuta' : 'Resumen'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('transcript')}
          style={[styles.tabButton, activeTab === 'transcript' && { backgroundColor: isDark ? '#282828' : '#E9ECEF' }]}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabButtonText, { color: colors.textMuted }, activeTab === 'transcript' && { color: colors.accent }]}>
            Transcripción
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('tasks')}
          style={[styles.tabButton, activeTab === 'tasks' && { backgroundColor: isDark ? '#282828' : '#E9ECEF' }]}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabButtonText, { color: colors.textMuted }, activeTab === 'tasks' && { color: colors.accent }]}>
            {userRole === 'company' ? 'Compromisos' : 'Tareas'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('alerts')}
          style={[styles.tabButton, activeTab === 'alerts' && { backgroundColor: isDark ? '#282828' : '#E9ECEF' }]}
          activeOpacity={0.8}
        >
          <Text style={[styles.tabButtonText, { color: colors.textMuted }, activeTab === 'alerts' && { color: colors.accent }]}>
            {userRole === 'company' ? 'Acuerdos' : 'Alertas'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content display */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {activeTab === 'summary' && (
          <Card variant="flat" style={styles.contentCard}>
            {userRole === 'company' && classDetail.meetingMinutes ? (
              <View style={{ marginBottom: 20 }}>
                <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 8 }]}>Acta y Acuerdos de la Reunión</Text>
                <Text style={[styles.summaryText, { color: colors.text, lineHeight: 22, fontStyle: 'italic', marginBottom: 16 }]}>
                  {classDetail.meetingMinutes}
                </Text>
                <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 14 }} />
              </View>
            ) : null}
            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 8 }]}>
              {userRole === 'company' ? 'Resumen de la Sesión' : 'Resumen Inteligente'}
            </Text>
            <Text style={[styles.summaryText, { color: colors.text }]}>
              {classDetail.summary || 'Generando resumen en segundo plano...'}
            </Text>
          </Card>
        )}

        {activeTab === 'transcript' && (
          <Card variant="flat" style={styles.contentCard}>
            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 14 }]}>
              Transcripción de Audio
            </Text>
            {classDetail.transcript ? (
              renderTranscriptParagraphs(classDetail.transcript)
            ) : (
              <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center', marginVertical: 20 }}>
                Generando transcripción en segundo plano...
              </Text>
            )}
          </Card>
        )}

        {activeTab === 'tasks' && (
          <Card variant="flat" style={styles.contentCard}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {userRole === 'company' ? 'Compromisos de Reunión' : 'Tareas sugeridas por la IA'}
            </Text>
            {classDetail.tasks.length === 0 ? (
              <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center', marginVertical: 20 }}>
                {userRole === 'company'
                  ? 'No se detectaron compromisos en esta reunión.'
                  : 'No se detectaron compromisos en esta clase.'}
              </Text>
            ) : (
              classDetail.tasks.map(task => (
                <TouchableOpacity
                  key={task.id}
                  style={[styles.detectedTaskRow, { borderBottomColor: colors.border }]}
                  onPress={() => toggleDetectedTask(task.id, task.isCompleted)}
                  activeOpacity={0.8}
                >
                  <View style={styles.taskCheckboxContainer}>
                    <View
                      style={[
                        styles.taskCheckbox,
                        { borderColor: colors.textMuted },
                        task.isCompleted && {
                          backgroundColor: colors.accent,
                          borderColor: colors.accent,
                        },
                      ]}
                    >
                      {task.isCompleted && (
                        <Ionicons name="checkmark" size={12} color={isDark ? '#121212' : '#FFFFFF'} />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.taskText,
                        { color: colors.text },
                        task.isCompleted && [styles.taskTextCompleted, { color: colors.textMuted }],
                      ]}
                    >
                      {task.title}
                    </Text>
                  </View>
                  {task.isCompleted ? (
                    <Ionicons name="checkmark-done" size={20} color={colors.accent} />
                  ) : (
                    <Ionicons name="time-outline" size={18} color="#FFA000" />
                  )}
                </TouchableOpacity>
              ))
            )}
          </Card>
        )}

        {activeTab === 'alerts' && (
          <Card variant="flat" style={styles.contentCard}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {userRole === 'company' ? 'Puntos Clave y Decisiones' : 'Compromisos y Notas IA'}
            </Text>
            {classDetail.reminders.length === 0 ? (
              <Text style={{ color: colors.textMuted, fontSize: 13, textAlign: 'center', marginVertical: 20 }}>
                {userRole === 'company'
                  ? 'No hay recordatorios o advertencias registradas.'
                  : 'No hay recordatorios adicionales para esta sesión.'}
              </Text>
            ) : (
              classDetail.reminders.map(alert => (
                <View
                  key={alert.id}
                  style={[
                    styles.alertItem,
                    {
                      backgroundColor: colors.surface,
                      borderColor: alert.type === 'urgent' ? colors.error : alert.type === 'warning' ? '#FFA000' : colors.accent,
                    },
                  ]}
                >
                  <Ionicons
                    name={alert.type === 'urgent' ? 'alert-circle' : alert.type === 'warning' ? 'warning-outline' : 'information-circle-outline'}
                    size={20}
                    color={alert.type === 'urgent' ? colors.error : alert.type === 'warning' ? '#FFA000' : colors.accent}
                    style={styles.alertIcon}
                  />
                  <Text style={[styles.alertText, { color: colors.text }]}>{alert.text}</Text>
                </View>
              ))
            )}
          </Card>
        )}
      </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  responsiveContainer: {
    flex: 1,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  playerCard: {
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 16,
    padding: 16,
  },
  playerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  playerMeta: {
    marginLeft: 12,
    flex: 1,
  },
  playerClassTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  playerClassMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  waveformContainer: {
    flexDirection: 'row',
    height: 60,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginVertical: 14,
  },
  waveformBar: {
    width: 4,
    borderRadius: 2,
    minHeight: 4,
  },
  progressContainer: {
    marginVertical: 4,
  },
  timeLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeLabelText: {
    fontSize: 11,
  },
  playerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  controlSubBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    marginHorizontal: 16,
  },
  playPauseBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 4,
  },
  playLoader: {
    width: 52,
    height: 52,
  },
  tabsContainer: {
    flexDirection: 'row',
    borderRadius: 8,
    marginHorizontal: 20,
    padding: 4,
    borderWidth: 1,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  tabButtonText: {
    fontSize: 11,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
  contentCard: {
    marginVertical: 0,
    padding: 20,
  },
  summaryText: {
    fontSize: 14,
    lineHeight: 22,
  },
  transcriptParagraph: {
    marginBottom: 16,
  },
  transcriptSpeaker: {
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 4,
  },
  transcriptTime: {
    fontWeight: 'normal',
    fontSize: 12,
  },
  transcriptSpeech: {
    fontSize: 14,
    lineHeight: 22,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 14,
  },
  detectedTaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
  },
  taskCheckboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 0.85,
  },
  taskCheckbox: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  taskText: {
    fontSize: 14,
    fontWeight: '500',
  },
  taskTextCompleted: {
    textDecorationLine: 'line-through',
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
    marginVertical: 6,
  },
  alertIcon: {
    marginRight: 10,
  },
  alertText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  loaderText: {
    fontSize: 14,
    marginTop: 12,
  },
});
