/**
 * AuthScreen — Login / Register
 *
 * L'utilisateur arrive ici depuis StoreSelectScreen
 * après avoir identifié le magasin.
 * Il peut aussi continuer en tant qu'invité (session anonyme déjà créée).
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { colors, typography } from '../utils/theme';

type Mode = 'login' | 'register';

export default function AuthScreen() {
  const navigation = useNavigation<any>();
  const { login, register, isLoading, storeId } = useAuthStore();

  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Champs requis', 'Veuillez remplir email et mot de passe');
      return;
    }
    if (!storeId) return;

    try {
      if (mode === 'login') {
        await login(email.trim(), password, storeId);
      } else {
        await register({ email: email.trim(), password, storeId, firstName, lastName });
      }
    } catch (err: any) {
      const msg = err?.response?.data?.error ?? 'Une erreur est survenue';
      Alert.alert('Erreur', msg);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>
          {mode === 'login' ? 'Bon retour 👋' : 'Créer un compte'}
        </Text>
        <Text style={styles.subtitle}>
          {mode === 'login'
            ? 'Connectez-vous pour retrouver vos tenues sauvegardées'
            : 'Créez un compte pour sauvegarder vos looks et construire votre profil style'}
        </Text>

        {/* Mode toggle */}
        <View style={styles.modeToggle}>
          <TouchableOpacity
            style={[styles.modeBtn, mode === 'login' && styles.modeBtnActive]}
            onPress={() => setMode('login')}
          >
            <Text style={[styles.modeBtnText, mode === 'login' && styles.modeBtnTextActive]}>
              Connexion
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeBtn, mode === 'register' && styles.modeBtnActive]}
            onPress={() => setMode('register')}
          >
            <Text style={[styles.modeBtnText, mode === 'register' && styles.modeBtnTextActive]}>
              Inscription
            </Text>
          </TouchableOpacity>
        </View>

        {/* Register-only fields */}
        {mode === 'register' && (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Prénom</Text>
              <TextInput
                style={styles.input}
                value={firstName}
                onChangeText={setFirstName}
                placeholder="Marie"
                autoCapitalize="words"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Nom</Text>
              <TextInput
                style={styles.input}
                value={lastName}
                onChangeText={setLastName}
                placeholder="Dupont"
                autoCapitalize="words"
              />
            </View>
          </View>
        )}

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="marie@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
        />

        <Text style={styles.label}>Mot de passe</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          secureTextEntry
          autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
        />

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={isLoading}>
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>
              {mode === 'login' ? 'Se connecter' : "Créer mon compte"}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.guestBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.guestText}>Continuer sans compte</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 24,
    backgroundColor: '#fff',
    justifyContent: 'center',
  },
  title: { fontSize: 28, fontFamily: typography.bold, color: colors.text, marginBottom: 8 },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    fontFamily: typography.regular,
    lineHeight: 20,
    marginBottom: 28,
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 4,
    marginBottom: 24,
  },
  modeBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 8 },
  modeBtnActive: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4 },
  modeBtnText: { fontSize: 14, fontFamily: typography.medium, color: colors.textSecondary },
  modeBtnTextActive: { color: colors.text },
  row: { flexDirection: 'row', gap: 12, marginBottom: 4 },
  label: { fontSize: 13, fontFamily: typography.medium, color: colors.text, marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: typography.regular,
    color: colors.text,
    backgroundColor: '#FAFAFA',
  },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  submitText: { color: '#fff', fontSize: 16, fontFamily: typography.semiBold },
  guestBtn: { alignItems: 'center', paddingVertical: 14 },
  guestText: { color: colors.textSecondary, fontSize: 14, fontFamily: typography.regular },
});
