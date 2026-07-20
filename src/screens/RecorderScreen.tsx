import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { MainTabScreenProps } from '../navigation/types';
import { classService, deviceService, Device } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const WAVE_BARS = 30;
const POLL_INTERVAL_MS = 2000;
const CONSECUTIVE_MISSES_THRESHOLD = 3;

type DeviceState = 'disconnected' | 'ready' | 'recording' | 'uploading' | 'processing' | 'finished';

const STATE_COLORS: Record<DeviceState, string> = {
  disconnected: '#9E9E9E',
  ready: '#1DB954',
  recording: '#FF3333',
  uploading: '#FFA000',
  processing: '#3D5AFE',
  finished: '#1DB954',
};

const STATE_LABELS: Record<DeviceState, string> = {
  disconnected: 'Desconectado',
  ready: 'Listo',
  recording: 'Grabando',
  uploading: 'Subiendo audio',
  processing: 'Procesando IA',
  finished: 'Clase creada',
};

const PIPELINE_STEPS = ['Grabando', 'Subiendo', 'Transcribiendo', 'IA', 'Listo'];
const PIPELINE_ICONS: any[] = ['mic', 'cloud-upload', 'document-text', 'sparkles', 'checkmark-done'];
const PIPELINE_COMPLETED_ICONS: any[] = ['checkmark-circle', 'checkmark-circle', 'checkmark-circle', 'checkmark-circle', 'checkmark-done'];

const findClassNoteBox = (devices: Device[]): Device | undefined =>
  devices.find(d => d.deviceId === 'ClassNote_Box_01' || d.name === 'ClassNote Box');

const getSmartTitle = (item: any): string => {
  if (item.title && !item.title.startsWith('http') && item.title.length > 4) return item.title;
  const dateStr = item.date || '';
  return `Grabación ${dateStr}`;
};

export const RecorderScreen: React.FC<MainTabScreenProps<'Grabar'>> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const { userRole } = useAuth();

  const [deviceState, setDeviceState] = useState<DeviceState>('disconnected');
  const [boxDevice, setBoxDevice] = useState<Device | null>(null);
  const [lastHeartbeatAgo, setLastHeartbeatAgo] = useState('--');

  const [recentClasses, setRecentClasses] = useState<any[]>([]);
  const [expandedClassId, setExpandedClassId] = useState<string | null>(null);
  const [classDetails, setClassDetails] = useState<{ [key: string]: any }>({});
  const [loadingTranscriptId, setLoadingTranscriptId] = useState<string | null>(null);
  const [lastCreatedClassId, setLastCreatedClassId] = useState<string | null>(null);

  const [audioPlayingId, setAudioPlayingId] = useState<string | null>(null);
  const [audioSound, setAudioSound] = useState<any>(null);
  const [audioPosition, setAudioPosition] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioLoadingId, setAudioLoadingId] = useState<string | null>(null);

  const [recordingDuration, setRecordingDuration] = useState(0);
  const [completionStep, setCompletionStep] = useState(-1);
  const [initialLoading, setInitialLoading] = useState(true);

  const hasInitialFetched = useRef(false);
  const consecutiveMisses = useRef(0);
  const timerRef = useRef<any>(null);
  const pollRef = useRef<any>(null);
  const classesPollRef = useRef<any>(null);
  const completionTimerRef = useRef<any>(null);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const waveAnims = useRef(Array.from({ length: WAVE_BARS }, () => new Animated.Value(0.3))).current;
  const statusDotScale = useRef(new Animated.Value(1)).current;
  const completionAnims = useRef(Array.from({ length: 5 }, () => new Animated.Value(0))).current;
  const finishedCheckScale = useRef(new Animated.Value(0)).current;
  const recordingStartRef = useRef<number | null>(null);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.06, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, []);

  useEffect(() => {
    if (deviceState === 'recording' || deviceState === 'uploading' || deviceState === 'processing') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(statusDotScale, { toValue: 1.3, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(statusDotScale, { toValue: 1, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      ).start();
    } else {
      statusDotScale.setValue(1);
    }
  }, [deviceState]);

  useEffect(() => {
    const animations = waveAnims.map((anim) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: Math.random() * 0.7 + 0.3, duration: 300 + Math.random() * 400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0.2, duration: 300 + Math.random() * 400, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ])
      )
    );
    if (deviceState === 'recording' || deviceState === 'uploading' || deviceState === 'processing') {
      animations.forEach(a => a.start());
    } else {
      animations.forEach(a => a.stop());
      waveAnims.forEach(a => a.setValue(0.3));
    }
    return () => animations.forEach(a => a.stop());
  }, [deviceState]);

  useEffect(() => {
    if (deviceState !== 'finished') {
      completionAnims.forEach(a => a.setValue(0));
      setCompletionStep(-1);
      finishedCheckScale.setValue(0);
      return;
    }
    Animated.sequence([
      Animated.delay(200),
      Animated.spring(finishedCheckScale, { toValue: 1, friction: 4, tension: 60, useNativeDriver: true }),
    ]).start();
    completionAnims.forEach((anim, i) => {
      Animated.timing(anim, { toValue: 1, duration: 350, delay: i * 500, useNativeDriver: true }).start();
    });
    const timers: any[] = [];
    for (let i = 0; i < 5; i++) {
      timers.push(setTimeout(() => setCompletionStep(i), (i + 1) * 500));
    }
    return () => timers.forEach(t => clearTimeout(t));
  }, [deviceState]);

  const startTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => setRecordingDuration(prev => prev + 1000), 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  }, []);

  const formatTime = (millis: number) => {
    const totalSeconds = Math.floor(millis / 1000);
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const fetchRecentClasses = useCallback(async () => {
    try {
      const data = await classService.getClasses();
      setRecentClasses(data.slice(0, 10));
    } catch (err) {
      console.error('Error al cargar grabaciones recientes:', err);
    }
  }, []);

  const syncDeviceState = useCallback((device: Device | null, prevState: DeviceState): DeviceState => {
    if (!device || !device.isOnline) {
      stopTimer();
      recordingStartRef.current = null;
      consecutiveMisses.current = 0;
      return 'disconnected';
    }

    consecutiveMisses.current = 0;
    const recState = device.recordingState;

    if (recState === 'recording') {
      if (prevState !== 'recording') {
        recordingStartRef.current = Date.now();
        startTimer();
      }
      return 'recording';
    }
    if (recState === 'uploading') return 'uploading';
    if (recState === 'processing') return 'processing';

    if (recState === 'idle' || !recState) {
      if (prevState === 'recording' || prevState === 'uploading' || prevState === 'processing') {
        stopTimer();
        recordingStartRef.current = null;
        return 'finished';
      }
      return 'ready';
    }

    return prevState;
  }, [startTimer, stopTimer]);

  const pollDevice = useCallback(async () => {
    try {
      const devices = await deviceService.getDevices();
      const device = findClassNoteBox(devices);
      setBoxDevice(device || null);

      if (device && device.lastSeenAt) {
        const lastSeenMs = new Date(device.lastSeenAt).getTime();
        const secsAgo = Math.floor((Date.now() - lastSeenMs) / 1000);
        if (secsAgo < 5) setLastHeartbeatAgo('Ahora');
        else if (secsAgo < 60) setLastHeartbeatAgo(`Hace ${secsAgo}s`);
        else setLastHeartbeatAgo(`Hace ${Math.floor(secsAgo / 60)}m`);
      } else {
        setLastHeartbeatAgo('--');
      }

      if (!hasInitialFetched.current) {
        hasInitialFetched.current = true;
        setDeviceState(syncDeviceState(device ?? null, 'disconnected'));
        setTimeout(() => setInitialLoading(false), 600);
        return;
      }

      if (!device || !device.isOnline) {
        consecutiveMisses.current++;
        if (consecutiveMisses.current >= CONSECUTIVE_MISSES_THRESHOLD) {
          setDeviceState('disconnected');
        }
        return;
      }

      consecutiveMisses.current = 0;
      setDeviceState(prev => syncDeviceState(device ?? null, prev));
    } catch {
      consecutiveMisses.current++;
      if (consecutiveMisses.current >= CONSECUTIVE_MISSES_THRESHOLD) {
        setDeviceState('disconnected');
      }
    }
  }, [syncDeviceState]);

  useEffect(() => {
    fetchRecentClasses();
    pollDevice();

    pollRef.current = setInterval(pollDevice, POLL_INTERVAL_MS);
    classesPollRef.current = setInterval(fetchRecentClasses, 12_000);

    return () => {
      clearInterval(pollRef.current);
      clearInterval(classesPollRef.current);
      stopTimer();
      if (completionTimerRef.current) clearInterval(completionTimerRef.current);
    };
  }, [pollDevice, fetchRecentClasses, stopTimer]);

  useEffect(() => {
    if (deviceState !== 'finished') return;
    completionTimerRef.current = setTimeout(() => {
      setDeviceState('ready');
    }, 8000);
    return () => { if (completionTimerRef.current) clearTimeout(completionTimerRef.current); };
  }, [deviceState]);

  const toggleTranscript = async (classId: string) => {
    if (expandedClassId === classId) { setExpandedClassId(null); return; }
    if (classDetails[classId]) { setExpandedClassId(classId); return; }
    setLoadingTranscriptId(classId);
    try {
      const detail = await classService.getClassDetail(classId);
      setClassDetails(prev => ({ ...prev, [classId]: detail }));
      setExpandedClassId(classId);
    } catch {}
    finally { setLoadingTranscriptId(null); }
  };

  const getAudioUrl = (audioUrl: string) => {
    if (!audioUrl) return '';
    if (audioUrl.startsWith('http')) return audioUrl;
    const serverRoot = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:5000/api').replace('/api', '');
    return `${serverRoot}${audioUrl}`;
  };

  const handlePlayAudio = async (classId: string, audioUrl: string) => {
    if (audioPlayingId === classId && audioSound) {
      try {
        const status = await audioSound.getStatusAsync();
        if (status.isLoaded && status.isPlaying) await audioSound.pauseAsync();
        else await audioSound.playAsync();
      } catch {}
      return;
    }
    if (audioSound) { await audioSound.unloadAsync().catch(() => {}); setAudioSound(null); }
    setAudioLoadingId(classId);
    try {
      const uri = getAudioUrl(audioUrl);
      const { sound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: true }, (status: any) => {
        if (status.isLoaded) {
          setAudioPosition(status.positionMillis || 0);
          setAudioDuration(status.durationMillis || 0);
          if (status.didJustFinish) { setAudioPlayingId(null); setAudioPosition(0); }
        }
      });
      setAudioSound(sound);
      setAudioPlayingId(classId);
    } catch {}
    finally { setAudioLoadingId(null); }
  };

  const circleBorderColor = STATE_COLORS[deviceState];

  const getPipelineStepIndex = (): number => {
    if (deviceState === 'recording') return 0;
    if (deviceState === 'uploading') return 1;
    if (deviceState === 'processing') return 2;
    if (deviceState === 'finished') return 4;
    return -1;
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>

        {/* ═══ HEADER ═══ */}
        <View style={styles.headerBlock}>
          <View style={styles.headerTitleRow}>
            <View style={[styles.headerIconWrap, { backgroundColor: circleBorderColor + '20' }]}>
              <Ionicons name="radio" size={16} color={circleBorderColor} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.headerDeviceName, { color: colors.text }]}>ClassNote Box</Text>
              <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>Monitor del dispositivo</Text>
            </View>
            <TouchableOpacity onPress={pollDevice} activeOpacity={0.7} style={styles.headerRefresh}>
              <Ionicons name="refresh-outline" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Device Info Card */}
          <View style={[styles.deviceCard, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
            <View style={styles.deviceCardTop}>
              <Animated.View style={[styles.deviceDot, { backgroundColor: circleBorderColor, transform: [{ scale: statusDotScale }] }]} />
              <View style={styles.deviceCardInfo}>
                <Text style={[styles.deviceCardName, { color: colors.text }]}>
                  {boxDevice ? 'ClassNote Box conectado' : 'Dispositivo desconectado'}
                </Text>
                <Text style={[styles.deviceCardStatus, { color: circleBorderColor }]}>
                  {STATE_LABELS[deviceState]}
                </Text>
              </View>
            </View>

            {boxDevice && (
              <View style={[styles.deviceCardDetails, { borderTopColor: colors.border }]}>
                <View style={styles.deviceDetailRow}>
                  <Text style={[styles.deviceDetailLabel, { color: colors.textMuted }]}>Conexión</Text>
                  <View style={styles.deviceDetailValueRow}>
                    <Ionicons name="wifi" size={10} color={colors.accent} />
                    <Text style={[styles.deviceDetailValue, { color: colors.text }]}>WiFi</Text>
                  </View>
                </View>
                {(boxDevice as any).firmware && (
                  <View style={styles.deviceDetailRow}>
                    <Text style={[styles.deviceDetailLabel, { color: colors.textMuted }]}>Firmware</Text>
                    <Text style={[styles.deviceDetailValue, { color: colors.text }]}>{(boxDevice as any).firmware}</Text>
                  </View>
                )}
                <View style={styles.deviceDetailRow}>
                  <Text style={[styles.deviceDetailLabel, { color: colors.textMuted }]}>Última comunicación</Text>
                  <Text style={[styles.deviceDetailValue, { color: colors.accent }]}>{lastHeartbeatAgo}</Text>
                </View>
              </View>
            )}

            <TouchableOpacity
              style={[styles.deviceCardAction, { borderTopColor: colors.border }]}
              onPress={() => (navigation as any).navigate('Profile')}
              activeOpacity={0.7}
            >
              <Ionicons name={boxDevice ? 'settings-outline' : 'link-outline'} size={14} color={colors.accent} />
              <Text style={[styles.deviceCardActionText, { color: colors.accent }]}>
                {boxDevice ? 'Configurar' : 'Vincular dispositivo'}
              </Text>
              <Ionicons name="chevron-forward" size={14} color={colors.accent} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ═══ CENTRAL STATUS CIRCLE ═══ */}
        <View style={styles.circleBlock}>
          <View style={styles.circleOuterWrap}>
            <Animated.View style={[styles.circlePulse, { borderColor: circleBorderColor + '20', transform: [{ scale: pulseAnim }] }]} />
            <Animated.View style={[styles.circleGlow, { backgroundColor: circleBorderColor + '08', transform: [{ scale: pulseAnim }] }]} />
            <View style={[styles.circleMain, { backgroundColor: colors.surface, borderColor: circleBorderColor, shadowColor: circleBorderColor }]}>

              {deviceState === 'disconnected' && (
                <View style={styles.circleContent}>
                  <View style={styles.circleIconWrapDisconnected}>
                    <Ionicons name="cloud-offline-outline" size={44} color={colors.textMuted} />
                  </View>
                  <Text style={[styles.circleStatus, { color: colors.textMuted, marginTop: 14 }]}>Sin dispositivo</Text>
                  <Text style={[styles.circleSubStatus, { color: colors.textMuted + '99' }]}>Enciende tu Box</Text>
                </View>
              )}

              {deviceState === 'ready' && (
                <View style={styles.circleContent}>
                  <View style={[styles.circleIconWrapReady, { backgroundColor: '#1DB95418' }]}>
                    <Ionicons name="mic-outline" size={52} color="#1DB954" />
                  </View>
                  <Text style={[styles.circleStatus, { color: '#1DB954', marginTop: 14 }]}>ClassNote Box listo</Text>
                  <Text style={[styles.circleSubStatus, { color: '#1DB95499' }]}>Presiona el botón para grabar</Text>
                </View>
              )}

              {deviceState === 'recording' && (
                <View style={styles.circleContent}>
                  <View style={styles.waveContainer}>
                    {waveAnims.map((anim, i) => (
                      <Animated.View key={i} style={[styles.waveBar, { backgroundColor: '#FF3333', height: anim.interpolate({ inputRange: [0, 1], outputRange: [6, 52] }) }]} />
                    ))}
                  </View>
                  <Text style={[styles.circleTimer, { color: '#FF3333' }]}>{formatTime(recordingDuration)}</Text>
                  <View style={styles.recordingLabelRow}>
                    <Text style={[styles.circleStatus, { color: '#FF3333' }]}>Grabando</Text>
                    <Animated.View style={[styles.recordingDot, { backgroundColor: '#FF3333', opacity: statusDotScale }]} />
                  </View>
                </View>
              )}

              {deviceState === 'uploading' && (
                <View style={styles.circleContent}>
                  <View style={styles.waveContainer}>
                    {waveAnims.map((anim, i) => (
                      <Animated.View key={i} style={[styles.waveBar, { backgroundColor: '#FFA000', height: anim.interpolate({ inputRange: [0, 1], outputRange: [6, 52] }) }]} />
                    ))}
                  </View>
                  <View style={styles.uploadIconOverlay}>
                    <Ionicons name="cloud-upload-outline" size={18} color="#FFA000" />
                  </View>
                  <Text style={[styles.circleStatus, { color: '#FFA000', marginTop: 8 }]}>Subiendo audio...</Text>
                </View>
              )}

              {deviceState === 'processing' && (
                <View style={styles.circleContent}>
                  <View style={styles.waveContainer}>
                    {waveAnims.map((anim, i) => (
                      <Animated.View key={i} style={[styles.waveBar, { backgroundColor: '#3D5AFE', height: anim.interpolate({ inputRange: [0, 1], outputRange: [6, 52] }) }]} />
                    ))}
                  </View>
                  <View style={styles.uploadIconOverlay}>
                    <ActivityIndicator size={16} color="#3D5AFE" />
                  </View>
                  <Text style={[styles.circleStatus, { color: '#3D5AFE', marginTop: 8 }]}>Analizando...</Text>
                </View>
              )}

              {deviceState === 'finished' && (
                <View style={styles.circleContent}>
                  <Animated.View style={[styles.finishedCheckCircle, { backgroundColor: '#1DB95420', transform: [{ scale: finishedCheckScale }] }]}>
                    <Ionicons name="checkmark" size={56} color="#1DB954" />
                  </Animated.View>
                  <Text style={[styles.circleStatus, { color: '#1DB954', marginTop: 10 }]}>¡Completado!</Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* ═══ PIPELINE VISUALIZATION ═══ */}
        {(deviceState === 'recording' || deviceState === 'uploading' || deviceState === 'processing' || deviceState === 'finished') && (
          <View style={[styles.pipelineContainer, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
            <Text style={[styles.pipelineTitle, { color: colors.text }]}>Progreso</Text>
            <View style={styles.pipelineRow}>
              {PIPELINE_STEPS.map((step, i) => {
                const activeIndex = getPipelineStepIndex();
                const isCompleted = i < activeIndex || (deviceState === 'finished' && i <= 4);
                const isActive = i === activeIndex && deviceState !== 'finished';
                const stepColor = isCompleted ? '#1DB954' : isActive ? circleBorderColor : colors.textMuted + '60';
                const textColor = isCompleted ? '#1DB954' : isActive ? circleBorderColor : colors.textMuted;
                return (
                  <React.Fragment key={i}>
                    <Animated.View style={[styles.pipelineStep, { opacity: completionAnims[i] }]}>
                      <View style={[styles.pipelineCircle, { borderColor: stepColor, backgroundColor: isCompleted ? '#1DB95420' : isActive ? stepColor + '15' : colors.surface }]}>
                        {isCompleted ? (
                          <Ionicons name="checkmark" size={14} color="#1DB954" />
                        ) : (
                          <Text style={[styles.pipelineStepNumber, { color: textColor }]}>{i + 1}</Text>
                        )}
                      </View>
                      <Text style={[styles.pipelineStepLabel, { color: textColor }]} numberOfLines={1}>{step}</Text>
                    </Animated.View>
                    {i < PIPELINE_STEPS.length - 1 && (
                      <View style={[styles.pipelineConnector, { backgroundColor: isCompleted ? '#1DB95440' : colors.textMuted + '20' }]} />
                    )}
                  </React.Fragment>
                );
              })}
            </View>
          </View>
        )}

        {/* ═══ STATUS INFO ═══ */}
        {deviceState === 'recording' && (
          <View style={[styles.infoBanner, { backgroundColor: '#FF333315', borderColor: '#FF333330' }]}>
            <Ionicons name="radio" size={16} color="#FF3333" />
            <Text style={[styles.infoBannerText, { color: '#FF3333' }]}>
              El dispositivo está grabando. Presiona el botón en el ESP32 para detener.
            </Text>
          </View>
        )}

        {deviceState === 'uploading' && (
          <View style={[styles.infoBanner, { backgroundColor: '#FFA00015', borderColor: '#FFA00030' }]}>
            <Ionicons name="cloud-upload-outline" size={16} color="#FFA000" />
            <Text style={[styles.infoBannerText, { color: '#FFA000' }]}>Subiendo audio al servidor...</Text>
          </View>
        )}

        {deviceState === 'processing' && (
          <View style={[styles.infoBanner, { backgroundColor: '#3D5AFE15', borderColor: '#3D5AFE30' }]}>
            <Ionicons name="sparkles-outline" size={16} color="#3D5AFE" />
            <Text style={[styles.infoBannerText, { color: '#3D5AFE' }]}>IA procesando la grabación. Esto toma unos segundos.</Text>
          </View>
        )}

        {deviceState === 'finished' && lastCreatedClassId && (
          <TouchableOpacity
            style={[styles.infoBanner, { backgroundColor: '#1DB95415', borderColor: '#1DB95430' }]}
            onPress={() => (navigation as any).navigate('ClassDetail', { classId: lastCreatedClassId, title: 'Grabación completada' })}
            activeOpacity={0.8}
          >
            <Ionicons name="checkmark-circle" size={16} color="#1DB954" />
            <Text style={[styles.infoBannerText, { color: '#1DB954', flex: 1 }]}>Clase procesada correctamente</Text>
            <Ionicons name="chevron-forward" size={14} color="#1DB954" />
          </TouchableOpacity>
        )}

        {deviceState === 'disconnected' && (
          <View style={[styles.infoBanner, { backgroundColor: colors.pendingBg, borderColor: colors.pendingText + '30' }]}>
            <Ionicons name="information-circle-outline" size={16} color={colors.pendingText} />
            <Text style={[styles.infoBannerText, { color: colors.pendingText }]}>
              Enciende tu ClassNote Box y presiona el botón para grabar una clase.
            </Text>
          </View>
        )}

        {/* ═══ COMPLETION ANIMATION ═══ */}
        {deviceState === 'finished' && (
          <View style={[styles.completionBlock, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
            {['Audio recibido', 'Transcripción completada', 'Resumen generado', 'Tareas detectadas', 'Clase lista'].map((label, i) => {
              const isReached = completionStep >= i;
              return (
                <Animated.View key={i} style={[styles.completionRow, { opacity: completionAnims[i] }]}>
                  <View style={[styles.completionIconWrap, { backgroundColor: isReached ? '#1DB95420' : colors.surface }]}>
                    <Ionicons
                      name={isReached ? 'checkmark-circle' : ['mic-outline', 'document-text-outline', 'sparkles-outline', 'checkbox-outline', 'checkmark-done-outline'][i] as any}
                      size={18}
                      color={isReached ? '#1DB954' : colors.textMuted}
                    />
                  </View>
                  <Text style={[styles.completionLabel, { color: isReached ? colors.text : colors.textMuted }]}>{label}</Text>
                </Animated.View>
              );
            })}
          </View>
        )}

        {/* ═══ DEMO ═══ */}
        <View style={[styles.demoBlock, { borderColor: colors.accent + '25', borderStyle: 'dashed', backgroundColor: colors.card }]}>
          <View style={styles.demoHeader}>
            <Ionicons name="sparkles" size={14} color={colors.accent} />
            <Text style={[styles.demoTitle, { color: colors.text }]}>Demostración IA</Text>
          </View>
          <Text style={[styles.demoDesc, { color: colors.textMuted }]}>
            {userRole === 'company' ? 'Observa cómo la IA genera minutas y acuerdos.' : 'Observa cómo la IA genera resúmenes y tareas.'}
          </Text>
          <TouchableOpacity
            style={[styles.demoBtn, { backgroundColor: colors.accent }]}
            onPress={() => (navigation as any).navigate('ClassDetail', { classId: 'demo', title: userRole === 'company' ? 'Demo: Reunión' : 'Demo: Clase IA' })}
            activeOpacity={0.8}
          >
            <Ionicons name="eye-outline" size={14} color={colors.textAccent} />
            <Text style={[styles.demoBtnText, { color: colors.textAccent }]}>Ver Ejemplo</Text>
          </TouchableOpacity>
        </View>

        {/* ═══ RECENT RECORDINGS ═══ */}
        <View style={[styles.recentBlock, { backgroundColor: colors.card, borderColor: colors.borderCard }]}>
          <View style={styles.recentHeader}>
            <View style={styles.recentTitleRow}>
              <Ionicons name="time-outline" size={16} color={colors.accent} />
              <Text style={[styles.recentTitle, { color: colors.text }]}>Grabaciones Recientes</Text>
            </View>
            <TouchableOpacity onPress={fetchRecentClasses} activeOpacity={0.7}>
              <Ionicons name="refresh-outline" size={16} color={colors.accent} />
            </TouchableOpacity>
          </View>

          {initialLoading && recentClasses.length === 0 ? (
            <View style={styles.skeletonContainer}>
              {[1, 2, 3].map((i) => (
                <View key={i} style={[styles.skeletonItem, { borderBottomColor: colors.border }]}>
                  <View style={styles.skeletonMain}>
                    <View style={[styles.skeletonBar, { backgroundColor: colors.textMuted + '15', width: '60%' }]} />
                    <View style={[styles.skeletonBar, { backgroundColor: colors.textMuted + '10', width: '30%', marginTop: 6 }]} />
                  </View>
                  <View style={[styles.skeletonBadge, { backgroundColor: colors.textMuted + '10' }]} />
                </View>
              ))}
            </View>
          ) : recentClasses.length === 0 ? (
            <View style={styles.recentEmpty}>
              <Ionicons name="mic-off-outline" size={40} color={colors.textMuted + '50'} />
              <Text style={[styles.recentEmptyText, { color: colors.textMuted }]}>No hay grabaciones todavía</Text>
              <Text style={[styles.recentEmptySub, { color: colors.textMuted }]}>Presiona el botón en tu ClassNote Box para comenzar</Text>
            </View>
          ) : (
            recentClasses.map((item) => {
              const isExpanded = expandedClassId === item.id;
              const detail = classDetails[item.id];
              const isLoading = loadingTranscriptId === item.id;
              const isPlaying = audioPlayingId === item.id;
              const isLoadingAudio = audioLoadingId === item.id;
              const statusColor = item.status === 'Listo' ? colors.accent : item.status === 'Procesando' ? '#3D5AFE' : '#FFA000';
              const smartTitle = getSmartTitle(item);
              const wordCount = detail?.transcript ? detail.transcript.split(/\s+/).filter(Boolean).length : null;

              return (
                <View key={item.id} style={[styles.recentItem, { borderBottomColor: colors.border }]}>
                  <View style={styles.recentItemMain}>
                    <View style={styles.recentItemLeft}>
                      <Text style={[styles.recentItemTitle, { color: colors.text }]} numberOfLines={1}>{smartTitle}</Text>
                      <Text style={[styles.recentItemMeta, { color: colors.textMuted }]}>
                        {item.date} · {item.duration}
                        {wordCount !== null && ` · ${wordCount} palabras`}
                      </Text>
                    </View>
                    <View style={styles.recentItemRight}>
                      <View style={[styles.recentBadge, { backgroundColor: statusColor + '18' }]}>
                        <Text style={[styles.recentBadgeText, { color: statusColor }]}>{item.status}</Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.recentActions}>
                    {item.audioUrl && (
                      <TouchableOpacity
                        style={[styles.recentActionBtn, { backgroundColor: isPlaying ? colors.accent + '20' : colors.surface, borderColor: colors.border }]}
                        onPress={() => handlePlayAudio(item.id, item.audioUrl)}
                        activeOpacity={0.7}
                      >
                        {isLoadingAudio ? (
                          <ActivityIndicator size={10} color={colors.accent} />
                        ) : (
                          <Ionicons name={isPlaying ? 'pause' : 'play'} size={10} color={isPlaying ? colors.accent : colors.textMuted} />
                        )}
                        <Text style={[styles.recentActionText, { color: isPlaying ? colors.accent : colors.textMuted }]}>
                          {isPlaying ? 'Pausar' : 'Escuchar'}
                        </Text>
                      </TouchableOpacity>
                    )}
                    {item.status === 'Listo' && (
                      <TouchableOpacity
                        style={[styles.recentActionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                        onPress={() => toggleTranscript(item.id)}
                        activeOpacity={0.7}
                      >
                        <Ionicons name={isExpanded ? 'chevron-up' : 'document-text-outline'} size={10} color={colors.accent} />
                        <Text style={[styles.recentActionText, { color: colors.accent }]}>
                          {isExpanded ? 'Ocultar' : 'Transcripción'}
                        </Text>
                        {isLoading && <ActivityIndicator size={8} color={colors.accent} style={{ marginLeft: 2 }} />}
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[styles.recentActionBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                      onPress={() => (navigation as any).navigate('ClassDetail', { classId: item.id, title: item.title })}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="sparkles-outline" size={10} color={colors.accent} />
                      <Text style={[styles.recentActionText, { color: colors.accent }]}>Resumen</Text>
                    </TouchableOpacity>
                  </View>

                  {isExpanded && detail && (
                    <View style={[styles.expandedContent, { backgroundColor: colors.surface }]}>
                      {detail.transcript && (
                        <View style={styles.expandedSection}>
                          <View style={styles.expandedSectionHeader}>
                            <Ionicons name="document-text-outline" size={14} color={colors.accent} />
                            <Text style={[styles.expandedSectionTitle, { color: colors.text }]}>Transcripción</Text>
                          </View>
                          <Text style={[styles.expandedSectionBody, { color: colors.textMuted }]} numberOfLines={8}>{detail.transcript}</Text>
                        </View>
                      )}
                      {detail.summary && (
                        <View style={styles.expandedSection}>
                          <View style={styles.expandedSectionHeader}>
                            <Ionicons name="sparkles-outline" size={14} color={colors.accent} />
                            <Text style={[styles.expandedSectionTitle, { color: colors.text }]}>Resumen IA</Text>
                          </View>
                          <Text style={[styles.expandedSectionBody, { color: colors.textMuted }]} numberOfLines={6}>{detail.summary}</Text>
                        </View>
                      )}
                    </View>
                  )}
                </View>
              );
            })
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContainer: { paddingBottom: 40 },

  headerBlock: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  headerIconWrap: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  headerDeviceName: { fontSize: 18, fontWeight: '700', letterSpacing: -0.3 },
  headerSubtitle: { fontSize: 12, marginTop: 1 },
  headerRefresh: { padding: 8 },

  deviceCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  deviceCardTop: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  deviceDot: { width: 14, height: 14, borderRadius: 7, marginRight: 14 },
  deviceCardInfo: { flex: 1 },
  deviceCardName: { fontSize: 14, fontWeight: '600' },
  deviceCardStatus: { fontSize: 12, fontWeight: '500', marginTop: 2 },
  deviceCardDetails: { borderTopWidth: 0.5, paddingHorizontal: 16, paddingVertical: 10 },
  deviceDetailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  deviceDetailLabel: { fontSize: 11 },
  deviceDetailValueRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  deviceDetailValue: { fontSize: 11, fontWeight: '600' },
  deviceCardAction: { borderTopWidth: 0.5, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  deviceCardActionText: { fontSize: 12, fontWeight: '600', flex: 1, marginLeft: 8 },

  circleBlock: { alignItems: 'center', paddingVertical: 28 },
  circleOuterWrap: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  circlePulse: { position: 'absolute', width: 270, height: 270, borderRadius: 135, borderWidth: 2 },
  circleGlow: { position: 'absolute', width: 290, height: 290, borderRadius: 145 },
  circleMain: {
    width: 248, height: 248, borderRadius: 124, borderWidth: 3,
    justifyContent: 'center', alignItems: 'center',
    shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 24, elevation: 12,
  },
  circleContent: { alignItems: 'center', justifyContent: 'center' },
  circleIconWrapDisconnected: { opacity: 0.7 },
  circleIconWrapReady: { padding: 12, borderRadius: 40 },
  circleTimer: { fontSize: 42, fontWeight: '700', fontVariant: ['tabular-nums'], letterSpacing: -1 },
  circleStatus: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  circleSubStatus: { fontSize: 11, fontWeight: '400', marginTop: 2 },
  recordingLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  recordingDot: { width: 8, height: 8, borderRadius: 4 },
  uploadIconOverlay: { marginTop: 8 },
  waveContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 56, gap: 2 },
  waveBar: { width: 5, borderRadius: 2.5, minHeight: 4 },
  finishedCheckCircle: { width: 84, height: 84, borderRadius: 42, justifyContent: 'center', alignItems: 'center' },

  pipelineContainer: { marginHorizontal: 20, marginTop: 12, borderRadius: 16, borderWidth: 1, padding: 16 },
  pipelineTitle: { fontSize: 12, fontWeight: '700', marginBottom: 14, textTransform: 'uppercase', letterSpacing: 0.5, opacity: 0.6 },
  pipelineRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pipelineStep: { alignItems: 'center', flex: 1 },
  pipelineCircle: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  pipelineStepNumber: { fontSize: 12, fontWeight: '700' },
  pipelineStepLabel: { fontSize: 9, fontWeight: '600', textAlign: 'center' },
  pipelineConnector: { width: 16, height: 2, borderRadius: 1, marginTop: -20 },

  infoBanner: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 20, marginTop: 8, padding: 12, borderRadius: 16, borderWidth: 1, gap: 10 },
  infoBannerText: { fontSize: 12.5, fontWeight: '500', flex: 1, lineHeight: 18 },

  completionBlock: { marginHorizontal: 20, marginTop: 12, borderRadius: 16, borderWidth: 1, padding: 16 },
  completionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 12 },
  completionIconWrap: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  completionLabel: { fontSize: 13, fontWeight: '500', flex: 1 },

  demoBlock: { marginHorizontal: 20, marginTop: 16, padding: 16, borderWidth: 1, borderRadius: 14, borderStyle: 'dashed' },
  demoHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  demoTitle: { fontSize: 14, fontWeight: '700' },
  demoDesc: { fontSize: 12, lineHeight: 17, marginBottom: 12 },
  demoBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 38, borderRadius: 19, gap: 6 },
  demoBtnText: { fontSize: 12, fontWeight: '700' },

  recentBlock: { marginHorizontal: 20, marginTop: 12, padding: 16, borderWidth: 1, borderRadius: 14 },
  recentHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, paddingBottom: 10, borderBottomWidth: 0.5, borderBottomColor: 'rgba(128,128,128,0.15)' },
  recentTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  recentTitle: { fontSize: 14, fontWeight: '700' },
  recentEmpty: { alignItems: 'center', paddingVertical: 28, gap: 4 },
  recentEmptyText: { fontSize: 14, fontWeight: '600', marginTop: 6 },
  recentEmptySub: { fontSize: 11 },
  recentItem: { borderBottomWidth: 0.5, paddingVertical: 12 },
  recentItemMain: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  recentItemLeft: { flex: 1, marginRight: 8 },
  recentItemTitle: { fontSize: 13, fontWeight: '600' },
  recentItemMeta: { fontSize: 10, marginTop: 2 },
  recentItemRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  recentBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  recentBadgeText: { fontSize: 9, fontWeight: '700' },
  recentActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  recentActionBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1, gap: 4 },
  recentActionText: { fontSize: 10, fontWeight: '600' },

  skeletonContainer: { paddingVertical: 8 },
  skeletonItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 0.5, paddingVertical: 14 },
  skeletonMain: { flex: 1 },
  skeletonBar: { height: 12, borderRadius: 6 },
  skeletonBadge: { width: 48, height: 20, borderRadius: 10 },

  expandedContent: { marginTop: 8, padding: 10, borderRadius: 8 },
  expandedSection: { marginBottom: 10 },
  expandedSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  expandedSectionTitle: { fontSize: 12, fontWeight: '700' },
  expandedSectionBody: { fontSize: 11, lineHeight: 17 },
});
