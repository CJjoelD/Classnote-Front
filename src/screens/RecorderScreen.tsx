import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  Dimensions,
} from 'react-native';
import { Audio } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { MainTabScreenProps } from '../navigation/types';
import api, { classService, deviceService } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/Card';
import { CustomButton } from '../components/CustomButton';

export const RecorderScreen: React.FC<MainTabScreenProps<'Grabar'>> = ({ navigation }) => {
  const { colors, isDark } = useTheme();
  const { userRole } = useAuth();
  
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [permissionResponse, requestPermission] = Audio.usePermissions();
  const [recordStatus, setRecordStatus] = useState<'idle' | 'recording' | 'paused' | 'stopped'>('idle');
  const [durationMillis, setDurationMillis] = useState(0);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [classTitle, setClassTitle] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isEsp32Connected, setIsEsp32Connected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  // Estados para grabaciones recientes y transcripciones inline
  const [recentClasses, setRecentClasses] = useState<any[]>([]);
  const [expandedClassId, setExpandedClassId] = useState<string | null>(null);
  const [classDetails, setClassDetails] = useState<{[key: string]: any}>({});
  const [loadingTranscriptId, setLoadingTranscriptId] = useState<string | null>(null);
  const [processingClassId, setProcessingClassId] = useState<string | null>(null);

  const timerRef = useRef<any>(null);

  const checkEsp32Connection = async (isInitial = false) => {
    if (isInitial) setIsConnecting(true);
    try {
      const devices = await deviceService.getDevices();
      
      // Check for any device with a recent heartbeat (within 90s), regardless of status field
      const myDevice = devices.find((d: any) =>
        d.lastSeenAt && Date.now() - new Date(d.lastSeenAt).getTime() < 90_000
      );
      
      setIsEsp32Connected(!!myDevice);
    } catch {
      setIsEsp32Connected(false);
    } finally {
      if (isInitial) setIsConnecting(false);
    }
  };

  const handleEsp32Action = () => {
    (navigation as any).navigate('Profile');
  };

  const fetchRecentClasses = async () => {
    try {
      const data = await classService.getClasses();
      setRecentClasses(data.slice(0, 5)); // Mostrar las 5 grabaciones más recientes
    } catch (err) {
      console.error('Error al cargar grabaciones recientes:', err);
    }
  };

  const toggleTranscript = async (classId: string) => {
    if (expandedClassId === classId) {
      setExpandedClassId(null);
      return;
    }

    if (classDetails[classId]) {
      setExpandedClassId(classId);
      return;
    }

    setLoadingTranscriptId(classId);
    try {
      const detail = await classService.getClassDetail(classId);
      setClassDetails(prev => ({ ...prev, [classId]: detail }));
      setExpandedClassId(classId);
    } catch (err) {
      console.error('Error al cargar detalle de clase:', err);
      Alert.alert('Error', 'No se pudo cargar la transcripción del servidor.');
    } finally {
      setLoadingTranscriptId(null);
    }
  };

  const handleDeleteClass = (classId: string, title: string) => {
    Alert.alert(
      'Eliminar grabación',
      `Se eliminará “${title}”, su audio, transcripción, resumen y tareas asociadas. Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await classService.deleteClass(classId);
              setRecentClasses((current) => current.filter((item) => item.id !== classId));
              setExpandedClassId((current) => current === classId ? null : current);
              Alert.alert('Grabación eliminada', 'La grabación y su análisis fueron eliminados.');
            } catch (error: any) {
              Alert.alert('No se pudo eliminar', error?.response?.data?.message || 'Inténtalo nuevamente.');
            }
          },
        },
      ]
    );
  };

  // Cargar grabaciones al montar y polling periódico para ESP32 + refresh de clases
  useEffect(() => {
    fetchRecentClasses();
    checkEsp32Connection(true);

    // Polling cada 15 segundos para detectar conexión/desconexión del ESP32
    const esp32Interval = setInterval(() => {
      checkEsp32Connection(false);
    }, 15_000);

    // Refresh grabaciones recientes cada 15s para detectar cambios de estado
    const classesInterval = setInterval(() => {
      fetchRecentClasses();
    }, 15_000);

    return () => {
      clearInterval(esp32Interval);
      clearInterval(classesInterval);
    };
  }, []);

  // Polling para detectar cuando termina el procesamiento de una clase
  useEffect(() => {
    if (!processingClassId) return;

    const checkProcessingStatus = setInterval(async () => {
      try {
        const detail = await classService.getClassDetail(processingClassId);
        if (detail.status === 'Listo') {
          setProcessingClassId(null);
          fetchRecentClasses();
          Alert.alert(
            'Procesamiento Completado',
            'Tu grabación ha sido procesada por la IA. Ya puedes ver el resumen, tareas y flashcards.',
            [{ text: 'Ver ahora', onPress: () => {} }]
          );
        } else if (detail.status === 'Pendiente') {
          // Error en procesamiento
          setProcessingClassId(null);
          Alert.alert(
            'Error en Procesamiento',
            'Hubo un error al procesar tu grabación. Por favor, intenta de nuevo.'
          );
        }
      } catch (err) {
        console.error('Error al verificar estado de procesamiento:', err);
      }
    }, 5_000); // Verificar cada 5 segundos

    // Timeout después de 5 minutos
    const timeout = setTimeout(() => {
      setProcessingClassId(null);
      Alert.alert(
        'Tiempo de espera agotado',
        'El procesamiento está tomando más tiempo del esperado. Verifica la lista de grabaciones más tarde.'
      );
    }, 5 * 60 * 1000);

    return () => {
      clearInterval(checkProcessingStatus);
      clearTimeout(timeout);
    };
  }, [processingClassId]);

  // Liberar recursos al desmontar el componente
  useEffect(() => {
    return () => {
      stopTimer();
      if (recording) {
        recording.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, [recording]);

  // Manejador del temporizador local
  const startTimer = () => {
    stopTimer();
    timerRef.current = setInterval(() => {
      setDurationMillis((prev) => prev + 1000);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const formatTime = (millis: number) => {
    const totalSeconds = Math.floor(millis / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    
    const displayMinutes = minutes < 10 ? `0${minutes}` : `${minutes}`;
    const displaySeconds = seconds < 10 ? `0${seconds}` : `${seconds}`;
    
    return `${displayMinutes}:${displaySeconds}`;
  };

  // Iniciar la grabación con permisos
  const startRecording = async () => {
    try {
      // Consulta el permiso nativo directamente. El estado del hook puede tardar un render
      // en actualizarse justo después de que el usuario lo concede.
      const nativePermission = await Audio.requestPermissionsAsync();
      if (nativePermission.status !== 'granted') {
        Alert.alert('Permiso denegado', 'Activa el permiso de micrófono de ClassNote desde los ajustes del teléfono.');
        return;
      }

      if (permissionResponse?.status !== 'granted') {
        const response = await requestPermission();
        if (response.status !== 'granted') {
          Alert.alert('Permiso Denegado', 'Se requiere acceso al micrófono para grabar tus clases.');
          return;
        }
      }

      // Configurar modo de audio para grabación
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      // Crear e iniciar grabación con calidad optimizada para voz (16kHz/64kbps)
      // Esto reduce el tamaño del archivo ~5x manteniendo calidad suficiente para transcripción
      const recordingOptions = {
        isMeteringEnabled: true,
        android: {
          extension: '.m4a',
          outputFormat: 2, // MPEG_4
          audioEncoder: 3, // AAC
          sampleRate: 16000,
          bitRate: 64000,
          numberOfChannels: 1,
        },
        ios: {
          extension: '.m4a',
          audioQuality: 128, // LOW
          sampleRate: 16000,
          bitRate: 64000,
          numberOfChannels: 1,
          outputFormat: 'aac',
        },
        web: {
          mimeType: 'audio/webm;codecs=opus',
          bitsPerSecond: 64000,
        },
      };

      const { recording: newRecording } = await Audio.Recording.createAsync(recordingOptions);

      setRecording(newRecording);
      setRecordStatus('recording');
      setDurationMillis(0);
      setAudioUri(null);
      startTimer();
    } catch (err) {
      console.error('Error al iniciar la grabación:', err);
      Alert.alert('Error', 'No se pudo iniciar la grabación del micrófono.');
    }
  };

  // Pausar la grabación actual
  const pauseRecording = async () => {
    if (!recording) return;
    try {
      await recording.pauseAsync();
      setRecordStatus('paused');
      stopTimer();
    } catch (err) {
      console.error('Error al pausar la grabación:', err);
    }
  };

  // Reanudar la grabación pausada
  const resumeRecording = async () => {
    if (!recording) return;
    try {
      await recording.startAsync();
      setRecordStatus('recording');
      startTimer();
    } catch (err) {
      console.error('Error al reanudar la grabación:', err);
    }
  };

  // Detener la grabación definitiva
  const stopRecording = async () => {
    if (!recording) return;
    try {
      setRecordStatus('stopped');
      stopTimer();

      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setAudioUri(uri);
      
      // Resetear configuraciones de audio a reproducción estándar
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: false,
      });
      
      setRecording(null);
    } catch (err) {
      console.error('Error al detener la grabación:', err);
      Alert.alert('Error', 'Ocurrió un error al intentar detener la grabación.');
    }
  };

  // Enviar archivo de audio al backend local mediante FormData
  const handleUpload = async () => {
    if (!audioUri) {
      Alert.alert('Falta Archivo', 'No hay ningún audio grabado.');
      return;
    }

    if (!classTitle.trim()) {
      Alert.alert('Falta Información', 'Por favor, asigna un título o materia a tu grabación.');
      return;
    }

    setIsUploading(true);
    try {
      let uploadedClassId: string | null = null;

      if (Platform.OS === 'web') {
        const recordedAudio = await fetch(audioUri);
        const audioBlob = await recordedAudio.blob();
        const formData = new FormData();
        formData.append('audio', audioBlob, `recording.${audioBlob.type.includes('webm') ? 'webm' : 'm4a'}`);
        formData.append('title', classTitle);

        const response = await api.post('/classes/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        uploadedClassId = response.data.class?.id;
      } else {
        const result = await classService.uploadAudio(audioUri, classTitle);
        uploadedClassId = result.class?.id;
      }
      
      Alert.alert(
        '¡Éxito!',
        userRole === 'company'
          ? 'El archivo de audio se ha subido correctamente. La IA está generando la minuta y acuerdos de tu reunión.'
          : 'El archivo de audio se ha subido correctamente. La Inteligencia Artificial está generando tu resumen.',
        [
          {
            text: 'Aceptar',
            onPress: () => {
              setClassTitle('');
              setAudioUri(null);
              setRecordStatus('idle');
              setDurationMillis(0);
              fetchRecentClasses();
              
              // Iniciar polling para notificar cuando termine el procesamiento
              if (uploadedClassId) {
                setProcessingClassId(uploadedClassId);
              }
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('Error al subir el audio:', error);
      Alert.alert('Error de Subida', 'No pudimos conectar con tu servidor local en este momento.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDiscard = () => {
    Alert.alert(
      'Descartar grabación',
      '¿Estás seguro de que deseas eliminar esta grabación? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sí, eliminar',
          style: 'destructive',
          onPress: () => {
            setAudioUri(null);
            setRecordStatus('idle');
            setDurationMillis(0);
            setClassTitle('');
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.responsiveContainer}>
          <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {userRole === 'company' ? 'Grabadora Corporativa' : 'Grabadora'}
          </Text>
          <Text style={[styles.headerSubtitle, { color: colors.textMuted }]}>
            {userRole === 'company'
              ? 'Registra tu reunión para generar minutas y acuerdos con IA'
              : 'Registra tu clase para generar un resumen con IA'}
          </Text>
        </View>

        {/* ESP32 Connection Panel */}
        <View style={styles.espConnectionContainer}>
          <Card variant="flat" style={[styles.espCard, { borderColor: isEsp32Connected ? colors.accent : colors.borderCard }]}>
            <View style={styles.espRow}>
              <View style={styles.espInfoCol}>
                <View style={styles.espStatusRow}>
                  <View style={[styles.statusIndicatorDot, { backgroundColor: isEsp32Connected ? '#1DB954' : '#FF3333' }]} />
                  <Text style={[styles.espStatusText, { color: colors.text }]}>
                    {isEsp32Connected ? 'ESP32 Activo' : 'ESP32 Inactivo'}
                  </Text>
                </View>
                <Text style={[styles.espDetails, { color: colors.textMuted }]}>
                  {isConnecting 
                    ? 'Buscando dispositivo ESP32...'
                    : isEsp32Connected
                    ? 'ClassNote Box · Conectado por Wi-Fi'
                    : 'Dispositivo no detectado.'}
                </Text>
              </View>

              <TouchableOpacity 
                style={[styles.espActionBtn, { backgroundColor: colors.card, borderColor: colors.border }]} 
                onPress={handleEsp32Action}
                activeOpacity={0.7}
              >
                {isConnecting ? (
                  <ActivityIndicator size="small" color={colors.accent} />
                ) : (
                  <>
                    <Ionicons 
                      name={isEsp32Connected ? "hardware-chip" : "hardware-chip-outline"} 
                      size={14} 
                      color={isEsp32Connected ? colors.accent : colors.textMuted} 
                      style={{ marginRight: 6 }}
                    />
                    <Text style={[styles.espActionBtnText, { color: colors.text }]}>
                      {isEsp32Connected ? 'Ver dispositivo' : 'Vincular ESP32'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </Card>
        </View>

        <View style={styles.mainContent}>
          {/* Audio recording circular display */}
          <View style={styles.recorderCircleContainer}>
            <View
              style={[
                styles.pulseCircle,
                { backgroundColor: colors.surface, borderColor: colors.borderCard },
                recordStatus === 'recording' && { borderColor: isEsp32Connected ? '#1DB954' : colors.accent, backgroundColor: isDark ? '#1C2E21' : '#EAF7EE' },
                recordStatus === 'paused' && { borderColor: '#FFA000', backgroundColor: isDark ? '#282318' : '#FFF9E6' },
              ]}
            >
              <Text style={[styles.timerText, { color: colors.text }]}>{formatTime(durationMillis)}</Text>
              <Text style={[styles.statusLabel, { color: colors.textMuted }]}>
                {recordStatus === 'recording'
                  ? (isEsp32Connected 
                      ? 'ESP32 transmitiendo audio...' 
                      : (userRole === 'company' ? 'Grabando reunión...' : 'Grabando clase...'))
                  : recordStatus === 'paused'
                  ? 'Grabación pausada'
                  : recordStatus === 'stopped'
                  ? 'Grabación completada'
                  : (isEsp32Connected
                      ? 'Listo (Entrada: ESP32)'
                      : (userRole === 'company' ? 'Listo para grabar reunión' : 'Listo para grabar'))}
              </Text>
            </View>
          </View>

          {/* Core recording control panel */}
          {recordStatus !== 'stopped' && (
            <View style={styles.controlsRow}>
              {/* Button pause/resume */}
              {recordStatus === 'recording' && (
                <TouchableOpacity
                  style={[styles.secondaryControlBtn, { backgroundColor: colors.surface }]}
                  onPress={pauseRecording}
                  activeOpacity={0.7}
                >
                  <Ionicons name="pause" size={24} color={colors.text} />
                </TouchableOpacity>
              )}

              {recordStatus === 'paused' && (
                <TouchableOpacity
                  style={[styles.secondaryControlBtn, { backgroundColor: colors.surface }]}
                  onPress={resumeRecording}
                  activeOpacity={0.7}
                >
                  <Ionicons name="play" size={24} color={colors.accent} />
                </TouchableOpacity>
              )}

              {/* Main Record Switch Button */}
              {recordStatus === 'idle' ? (
                <TouchableOpacity
                  style={[styles.mainRecordBtn, { backgroundColor: isDark ? '#FFFFFF' : '#121212' }]}
                  onPress={startRecording}
                  activeOpacity={0.8}
                >
                  <View style={styles.innerRecordBtnRed} />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.mainRecordBtn, { backgroundColor: colors.accent }]}
                  onPress={stopRecording}
                  activeOpacity={0.8}
                >
                  <View style={[styles.innerRecordBtnStop, { backgroundColor: colors.background }]} />
                </TouchableOpacity>
              )}

              {/* Empty spacing for visual alignment */}
              {(recordStatus === 'recording' || recordStatus === 'paused') && (
                <View style={styles.placeholderControl} />
              )}
            </View>
          )}

          {/* Form details once recorded */}
          {recordStatus === 'stopped' && audioUri && (
            <Card variant="flat" style={styles.uploadCard}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {userRole === 'company' ? 'Detalles de la Reunión' : 'Detalles de la Clase'}
              </Text>
              
              <TextInput
                placeholder={userRole === 'company' ? 'Proyecto o departamento (ej: Marketing)' : 'Escribe el nombre de la materia (ej: Algoritmos)'}
                placeholderTextColor={colors.textMuted}
                style={[styles.titleInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.borderCard }]}
                value={classTitle}
                onChangeText={setClassTitle}
                keyboardAppearance={isDark ? 'dark' : 'light'}
              />

              {isUploading ? (
                <View style={styles.uploadProgress}>
                  <ActivityIndicator size="large" color={colors.accent} style={{ marginBottom: 12 }} />
                  <Text style={[styles.uploadProgressText, { color: colors.text }]}>Subiendo audio al backend...</Text>
                  <Text style={[styles.uploadProgressDetail, { color: colors.textMuted }]}>La IA está esperando procesar tu audio.</Text>
                </View>
              ) : (
                <View style={styles.uploadActionRow}>
                  <TouchableOpacity
                    style={[styles.discardBtn, { borderColor: 'rgba(255, 51, 51, 0.3)' }]}
                    onPress={handleDiscard}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="trash-outline" size={20} color="#FF3333" />
                    <Text style={styles.discardText}>Descartar</Text>
                  </TouchableOpacity>

                  <CustomButton
                    title="Subir y Analizar"
                    onPress={handleUpload}
                    variant="primary"
                    style={styles.uploadSubmitBtn}
                  />
                </View>
              )}
            </Card>
          )}

          {/* IA Demo Preview Card */}
          {recordStatus === 'idle' && (
            <Card variant="flat" style={styles.demoCard}>
              <View style={styles.demoHeaderRow}>
                <Ionicons name="sparkles" size={16} color={colors.accent} style={{ marginRight: 6 }} />
                <Text style={[styles.demoCardTitle, { color: colors.text }]}>
                  Demostración de Procesamiento de IA
                </Text>
              </View>
              <Text style={[styles.demoCardDescription, { color: colors.textMuted }]}>
                {userRole === 'company'
                  ? 'Observa un ejemplo detallado de cómo la IA de ClassNote analiza la grabación del ESP32, generando la minuta, la transcripción con marcas de tiempo, compromisos y acuerdos clave.'
                  : 'Observa un ejemplo de cómo la IA analiza la grabación del ESP32, estructurando el resumen inteligente, la transcripción completa, y tus tareas sugeridas.'}
              </Text>
              <TouchableOpacity
                style={[styles.demoActionBtn, { backgroundColor: colors.accent }]}
                onPress={() => {
                  (navigation as any).navigate('ClassDetail', { 
                    classId: 'demo', 
                    title: userRole === 'company' ? 'Demo: Reunión Técnica ESP32' : 'Demo: Clase de Inteligencia Artificial' 
                  });
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="eye-outline" size={16} color="#121212" style={{ marginRight: 6 }} />
                <Text style={styles.demoActionBtnText}>
                  Ver Ejemplo de Transcripción y Resumen
                </Text>
              </TouchableOpacity>
            </Card>
          )}

          {/* Grabaciones y Transcripciones Recientes (Requerido por el Usuario) */}
          {recordStatus === 'idle' && (
            <Card variant="flat" style={[styles.recentCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <View style={styles.recentHeaderRow}>
                <View style={styles.recentTitleLeft}>
                  <Ionicons name="list" size={18} color={colors.accent} style={{ marginRight: 6 }} />
                  <Text style={[styles.recentCardTitle, { color: colors.text }]}>
                    Grabaciones Recientes y Transcripciones
                  </Text>
                </View>
                <TouchableOpacity onPress={fetchRecentClasses} style={styles.refreshBtn} activeOpacity={0.7}>
                  <Ionicons name="refresh" size={18} color={colors.accent} />
                </TouchableOpacity>
              </View>

              {recentClasses.length === 0 ? (
                <Text style={[styles.emptyRecentText, { color: colors.textMuted }]}>
                  No hay grabaciones registradas en el servidor.
                </Text>
              ) : (
                recentClasses.map((item) => {
                  const isExpanded = expandedClassId === item.id;
                  const detail = classDetails[item.id];
                  const isLoading = loadingTranscriptId === item.id;

                  return (
                    <View key={item.id} style={[styles.classItemRow, { borderBottomColor: colors.border }]}>
                      <View style={styles.classItemHeader}>
                        <View style={styles.classItemMeta}>
                          <Text style={[styles.classItemTitleText, { color: colors.text }]}>{item.title}</Text>
                          <Text style={[styles.classItemSubText, { color: colors.textMuted }]}>
                            {item.date} · {item.duration}
                          </Text>
                        </View>
                        
                        {/* Status Badge */}
                        <View style={[
                          styles.statusBadge,
                          item.status === 'Listo' ? { backgroundColor: colors.successBg } :
                          item.status === 'Procesando' ? { backgroundColor: colors.processingBg } :
                          { backgroundColor: colors.pendingBg }
                        ]}>
                          <Text style={[
                            styles.statusBadgeText,
                            item.status === 'Listo' ? { color: colors.accent } :
                            item.status === 'Procesando' ? { color: colors.processingText } :
                            { color: colors.pendingText }
                          ]}>
                            {item.status}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => handleDeleteClass(item.id, item.title)}
                          style={[styles.deleteClassButton, { backgroundColor: colors.errorBg }]}
                          accessibilityLabel={`Eliminar ${item.title}`}
                        >
                          <Ionicons name="trash-outline" size={16} color={colors.error} />
                        </TouchableOpacity>
                      </View>

                      {item.status === 'Listo' && (
                        <View style={styles.actionRow}>
                          <TouchableOpacity
                            style={[styles.actionLink, { backgroundColor: colors.surface }]}
                            onPress={() => toggleTranscript(item.id)}
                            activeOpacity={0.7}
                          >
                            <Ionicons 
                              name={isExpanded ? "chevron-up" : "chevron-down"} 
                              size={14} 
                              color={colors.accent} 
                              style={{ marginRight: 6 }} 
                            />
                            <Text style={[styles.actionLinkText, { color: colors.accent }]}>
                              {isExpanded ? 'Ocultar Transcripción' : 'Ver Transcripción'}
                            </Text>
                          </TouchableOpacity>
                          
                          {isLoading && (
                            <ActivityIndicator size="small" color={colors.accent} style={{ marginLeft: 12 }} />
                          )}
                        </View>
                      )}

                      {isExpanded && detail && (
                        <View style={[styles.transcriptContainer, { backgroundColor: colors.surface }]}>
                          <Text style={[styles.transcriptSectionTitle, { color: colors.text }]}>Transcripción:</Text>
                          <Text style={[styles.transcriptBodyText, { color: colors.text }]}>
                            {detail.transcript || 'No hay transcripción disponible.'}
                          </Text>
                          
                          {detail.summary && (
                            <>
                              <Text style={[styles.transcriptSectionTitle, { color: colors.text, marginTop: 12 }]}>Resumen IA:</Text>
                              <Text style={[styles.transcriptBodyText, { color: colors.textMuted }]}>
                                {detail.summary}
                              </Text>
                            </>
                          )}
                        </View>
                      )}
                    </View>
                  );
                })
              )}
            </Card>
          )}
        </View>
        </ScrollView>
        </View>
      </KeyboardAvoidingView>

      {/* MODAL DE GRABACIÓN */}
      <Modal
        visible={recordStatus === 'recording' || recordStatus === 'paused'}
        transparent
        animationType="fade"
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: isDark ? '#1A1A2E' : '#FFFFFF' }]}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <View style={[styles.modalStatusDot, { backgroundColor: recordStatus === 'recording' ? '#FF3333' : '#FFA000' }]} />
              <Text style={[styles.modalStatusText, { color: recordStatus === 'recording' ? '#FF3333' : '#FFA000' }]}>
                {recordStatus === 'recording' ? 'GRABANDO' : 'PAUSADO'}
              </Text>
            </View>

            {/* Timer grande */}
            <Text style={[styles.modalTimer, { color: colors.text }]}>{formatTime(durationMillis)}</Text>

            {/* Info del dispositivo */}
            <View style={[styles.modalDeviceInfo, { backgroundColor: colors.surface }]}>
              <Ionicons 
                name={isEsp32Connected ? "hardware-chip" : "phone-portrait"} 
                size={16} 
                color={isEsp32Connected ? '#1DB954' : colors.textMuted} 
              />
              <Text style={[styles.modalDeviceText, { color: colors.textMuted }]}>
                {isEsp32Connected ? 'ESP32 · grabando por Wi-Fi' : 'Micrófono del teléfono'}
              </Text>
            </View>

            {/* Indicador de pulso */}
            {recordStatus === 'recording' && (
              <View style={styles.pulseContainer}>
                <View style={[styles.pulseRing, styles.pulseRing1]} />
                <View style={[styles.pulseRing, styles.pulseRing2]} />
                <View style={[styles.pulseRing, styles.pulseRing3]} />
                <View style={[styles.pulseDot, { backgroundColor: '#FF3333' }]} />
              </View>
            )}

            {/* Controles */}
            <View style={styles.modalControls}>
              {recordStatus === 'recording' ? (
                <TouchableOpacity
                  style={[styles.modalPauseBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={pauseRecording}
                  activeOpacity={0.7}
                >
                  <Ionicons name="pause" size={24} color={colors.text} />
                  <Text style={[styles.modalControlLabel, { color: colors.text }]}>Pausar</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.modalPauseBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={resumeRecording}
                  activeOpacity={0.7}
                >
                  <Ionicons name="play" size={24} color={colors.accent} />
                  <Text style={[styles.modalControlLabel, { color: colors.text }]}>Reanudar</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.modalStopBtn}
                onPress={stopRecording}
                activeOpacity={0.8}
              >
                <View style={styles.modalStopIcon} />
                <Text style={styles.modalStopLabel}>Detener</Text>
              </TouchableOpacity>
            </View>

            {/* Consejo */}
            <Text style={[styles.modalHint, { color: colors.textMuted }]}>
              {isEsp32Connected 
                ? 'El ESP32 está grabando el audio directamente'
                : 'Mantén el teléfono cerca del origen del audio'}
            </Text>
          </View>
        </View>
      </Modal>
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
  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },
  mainContent: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  recorderCircleContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  pulseCircle: {
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  timerText: {
    fontSize: 42,
    fontWeight: 'bold',
  },
  statusLabel: {
    fontSize: 14,
    marginTop: 10,
    fontWeight: '500',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 100,
    width: '100%',
  },
  mainRecordBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 24,
  },
  innerRecordBtnRed: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FF3333', // Red inner dot for record
  },
  innerRecordBtnStop: {
    width: 26,
    height: 26,
    borderRadius: 4,
  },
  secondaryControlBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderControl: {
    width: 50,
    height: 50,
  },
  uploadCard: {
    width: '100%',
    padding: 20,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  titleInput: {
    borderRadius: 8,
    borderWidth: 1,
    height: 50,
    paddingHorizontal: 16,
    fontSize: 15,
    marginBottom: 16,
  },
  uploadActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  discardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 0.35,
    height: 52,
    borderWidth: 1,
    borderRadius: 26,
  },
  discardText: {
    color: '#FF3333',
    fontWeight: 'bold',
    marginLeft: 6,
    fontSize: 14,
  },
  uploadSubmitBtn: {
    flex: 0.6,
    marginVertical: 0,
  },
  uploadProgress: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  uploadProgressText: {
    fontSize: 15,
    fontWeight: 'bold',
  },
  uploadProgressDetail: {
    fontSize: 12,
    marginTop: 4,
  },
  espConnectionContainer: {
    paddingHorizontal: 20,
    marginTop: 0,
    marginBottom: 10,
    width: '100%',
  },
  espCard: {
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
  },
  espRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  espInfoCol: {
    flex: 0.7,
  },
  espStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  statusIndicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  espStatusText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  espDetails: {
    fontSize: 11,
    lineHeight: 14,
  },
  espActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 14,
  },
  espActionBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  demoCard: {
    width: '100%',
    padding: 16,
    marginTop: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(29, 185, 84, 0.15)',
    borderStyle: 'dashed',
  },
  demoHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  demoCardTitle: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  demoCardDescription: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 12,
  },
  demoActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    borderRadius: 20,
  },
  demoActionBtnText: {
    color: '#121212',
    fontWeight: 'bold',
    fontSize: 13,
  },
  recentCard: {
    width: '100%',
    padding: 16,
    marginTop: 20,
    borderRadius: 10,
    borderWidth: 1,
  },
  recentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    paddingBottom: 8,
  },
  recentTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recentCardTitle: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  refreshBtn: {
    padding: 4,
  },
  emptyRecentText: {
    fontSize: 12,
    textAlign: 'center',
    marginVertical: 12,
  },
  classItemRow: {
    borderBottomWidth: 1,
    paddingVertical: 12,
  },
  classItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  classItemMeta: {
    flex: 0.7,
  },
  classItemTitleText: {
    fontSize: 14,
    fontWeight: '600',
  },
  classItemSubText: {
    fontSize: 11,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  deleteClassButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  actionLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  actionLinkText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  transcriptContainer: {
    marginTop: 10,
    padding: 12,
    borderRadius: 8,
  },
  transcriptSectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  transcriptBodyText: {
    fontSize: 12,
    lineHeight: 16,
  },

  // === MODAL DE GRABACIÓN ===
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '85%',
    maxWidth: 360,
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.4,
    shadowRadius: 30,
    elevation: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  modalStatusText: {
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  modalTimer: {
    fontSize: 56,
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
    marginBottom: 16,
  },
  modalDeviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 24,
    gap: 8,
  },
  modalDeviceText: {
    fontSize: 12,
    fontWeight: '500',
  },

  // Pulso animado
  pulseContainer: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
  },
  pulseRing: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: '#FF3333',
    opacity: 0,
  },
  pulseRing1: {
    // Se anima con Animated.loop en una versión futura
    opacity: 0.15,
  },
  pulseRing2: {
    width: 60,
    height: 60,
    borderRadius: 30,
    opacity: 0.3,
  },
  pulseRing3: {
    width: 40,
    height: 40,
    borderRadius: 20,
    opacity: 0.5,
  },
  pulseDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },

  // Controles del modal
  modalControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 20,
  },
  modalPauseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  modalControlLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  modalStopBtn: {
    alignItems: 'center',
    backgroundColor: '#FF3333',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 16,
  },
  modalStopIcon: {
    width: 20,
    height: 20,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  modalStopLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 4,
  },
  modalHint: {
    fontSize: 11,
    textAlign: 'center',
  },
});
