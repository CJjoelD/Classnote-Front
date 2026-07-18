import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { AuthStackScreenProps } from '../navigation/types';
import { CustomButton } from '../components/CustomButton';
import { CustomInput } from '../components/CustomInput';
import { Card } from '../components/Card';

export const RegisterScreen: React.FC<AuthStackScreenProps<'Register'>> = ({ navigation }) => {
  const { register } = useAuth();
  const { theme, colors, toggleTheme, isDark } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<'student' | 'company'>('student');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});

  const validate = () => {
    let isValid = true;
    const newErrors: { name?: string; email?: string; password?: string } = {};

    if (!name) {
      newErrors.name = 'El nombre completo es requerido';
      isValid = false;
    } else if (name.length < 3) {
      newErrors.name = 'El nombre debe tener al menos 3 caracteres';
      isValid = false;
    }

    if (!email) {
      newErrors.email = 'El correo electrónico es requerido';
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'El formato del correo es inválido';
      isValid = false;
    }

    if (!password) {
      newErrors.password = 'La contraseña es requerida';
      isValid = false;
    } else if (password.length < 6) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres';
      isValid = false;
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleRegister = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      await register(name, email, password, selectedRole);
      Alert.alert(
        'Registro Exitoso',
        selectedRole === 'company'
          ? 'Tu cuenta corporativa ha sido creada y registrada con éxito. ¡Bienvenido a ClassNote Enterprise!'
          : '¡Usuario registrado con éxito! Tu sesión ha sido iniciada.'
      );
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || 'Hubo un error al crear la cuenta. Inténtalo más tarde.';
      Alert.alert(
        'Error de Registro',
        errorMessage
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer} keyboardShouldPersistTaps="handled">
        <View style={styles.responsiveWrapper}>
          {/* Header Controls (Back and Theme) */}
          <View style={styles.headerControls}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => navigation.navigate('Login')}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-back" size={24} color={colors.text} />
              <Text style={[styles.backText, { color: colors.text }]}>Volver</Text>
            </TouchableOpacity>
            
            <TouchableOpacity onPress={toggleTheme} style={styles.themeToggleBtn} activeOpacity={0.7}>
              <Ionicons
                name={theme === 'dark' ? 'sunny-outline' : 'moon-outline'}
                size={24}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.header}>
            <Ionicons name="person-add-outline" size={60} color={colors.accent} style={styles.logo} />
            <Text style={[styles.brandName, { color: colors.text }]}>Crear Cuenta</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              Regístrate para comenzar a resumir tus clases
            </Text>
          </View>

          <Card variant="flat" style={styles.registerCard}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Introduce tus datos</Text>

            {/* Segmented Role Selector */}
            <View style={[styles.roleSelectorContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <TouchableOpacity
                style={[
                  styles.roleSelectorOption,
                  selectedRole === 'student' && { backgroundColor: colors.accent },
                ]}
                onPress={() => setSelectedRole('student')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="school"
                  size={16}
                  color={selectedRole === 'student' ? '#121212' : colors.textMuted}
                  style={styles.roleIcon}
                />
                <Text
                  style={[
                    styles.roleSelectorText,
                    { color: colors.textMuted },
                    selectedRole === 'student' && styles.roleSelectorTextActive,
                  ]}
                >
                  Estudiante
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.roleSelectorOption,
                  selectedRole === 'company' && { backgroundColor: colors.accent },
                ]}
                onPress={() => setSelectedRole('company')}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="business"
                  size={16}
                  color={selectedRole === 'company' ? '#121212' : colors.textMuted}
                  style={styles.roleIcon}
                />
                <Text
                  style={[
                    styles.roleSelectorText,
                    { color: colors.textMuted },
                    selectedRole === 'company' && styles.roleSelectorTextActive,
                  ]}
                >
                  Empresa
                </Text>
              </TouchableOpacity>
            </View>

            <CustomInput
              label="Nombre completo"
              placeholder="Anthony Gonzalez"
              iconName="person-outline"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errors.name) setErrors({ ...errors, name: undefined });
              }}
              error={errors.name}
              autoCapitalize="words"
            />

            <CustomInput
              label="Correo electrónico"
              placeholder="correo@universidad.edu"
              iconName="mail-outline"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors({ ...errors, email: undefined });
              }}
              error={errors.email}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <CustomInput
              label="Contraseña"
              placeholder="••••••••"
              iconName="lock-closed-outline"
              isPassword={true}
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors({ ...errors, password: undefined });
              }}
              error={errors.password}
            />

            <CustomButton
              title="Crear cuenta"
              onPress={handleRegister}
              loading={loading}
              style={styles.submitBtn}
            />
          </Card>

          {/* Bottom login link */}
          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: colors.textMuted }]}>¿Ya tienes una cuenta?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')} activeOpacity={0.7}>
              <Text style={[styles.loginLink, { color: colors.accent }]}> Inicia sesión</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  responsiveWrapper: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  headerControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  backText: {
    fontSize: 15,
    fontWeight: 'bold',
    marginLeft: 6,
  },
  themeToggleBtn: {
    padding: 8,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logo: {
    marginBottom: 8,
  },
  brandName: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  registerCard: {
    width: '100%',
    padding: 24,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  roleSelectorContainer: {
    flexDirection: 'row',
    borderRadius: 22,
    padding: 4,
    marginBottom: 20,
    borderWidth: 1,
  },
  roleSelectorOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 18,
  },
  roleIcon: {
    marginRight: 6,
  },
  roleSelectorText: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  roleSelectorTextActive: {
    color: '#121212',
  },
  submitBtn: {
    marginTop: 18,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  footerText: {
    fontSize: 14,
  },
  loginLink: {
    fontSize: 14,
    fontWeight: 'bold',
  },
});
