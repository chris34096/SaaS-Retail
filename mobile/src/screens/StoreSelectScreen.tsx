/**
 * StoreSelectScreen
 *
 * Premier écran affiché au lancement.
 * Le client scanne le QR code affiché à l'entrée du magasin
 * ou le sélectionne dans une liste (démo).
 *
 * Le QR code encode :  styleai://store/{storeId}
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { CameraView, Camera } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { colors, typography } from '../utils/theme';

// ─── Demo stores (used when no QR code is available) ─────────────────────────
const DEMO_STORES = [
  { id: '550e8400-e29b-41d4-a716-446655440001', name: 'StyleStore Paris Marais' },
  { id: '550e8400-e29b-41d4-a716-446655440002', name: 'Mode & Co Bordeaux' },
];

export default function StoreSelectScreen() {
  const navigation = useNavigation<any>();
  const { loginAnonymous, setStore, isLoading } = useAuthStore();

  const [scanning, setScanning] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);

  const handleStoreSelected = useCallback(
    async (storeId: string) => {
      try {
        await loginAnonymous(storeId);
        // Navigation is handled by AppNavigator reacting to isAuthenticated
      } catch (err: any) {
        Alert.alert('Erreur', err?.response?.data?.error ?? 'Impossible de se connecter au magasin');
      }
    },
    [loginAnonymous],
  );

  const startScanning = useCallback(async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasPermission(status === 'granted');
    if (status === 'granted') setScanning(true);
    else Alert.alert('Caméra requise', 'Autorisez la caméra pour scanner le QR code du magasin');
  }, []);

  const handleQRScanned = useCallback(
    ({ data }: { data: string }) => {
      setScanning(false);
      // Expected format: styleai://store/{storeId}
      const match = data.match(/styleai:\/\/store\/([a-f0-9-]{36})/i);
      if (match) {
        handleStoreSelected(match[1]);
      } else {
        Alert.alert('QR Code invalide', 'Ce QR code ne correspond pas à un magasin StyleAI');
      }
    },
    [handleStoreSelected],
  );

  if (scanning && hasPermission) {
    return (
      <View style={{ flex: 1 }}>
        <CameraView
          style={StyleSheet.absoluteFillObject}
          onBarcodeScanned={handleQRScanned}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        />
        <View style={styles.qrOverlay}>
          <View style={styles.qrFrame} />
          <Text style={styles.qrHint}>Scannez le QR code à l'entrée du magasin</Text>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => setScanning(false)}>
            <Text style={styles.cancelText}>Annuler</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <LinearGradient colors={['#4F46E5', '#7C3AED']} style={styles.container}>
      {/* Logo */}
      <View style={styles.logoSection}>
        <Text style={styles.logo}>✦ StyleAI</Text>
        <Text style={styles.tagline}>Votre personal shopper IA</Text>
      </View>

      {/* Main CTA */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Bienvenue en magasin</Text>
        <Text style={styles.cardSubtitle}>
          Scannez le QR code à l'entrée pour commencer à créer vos tenues
        </Text>

        <TouchableOpacity style={styles.scanBtn} onPress={startScanning} disabled={isLoading}>
          {isLoading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <Text style={styles.scanBtnIcon}>📷</Text>
              <Text style={styles.scanBtnText}>Scanner le QR du magasin</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Demo stores separator */}
        <View style={styles.separator}>
          <View style={styles.separatorLine} />
          <Text style={styles.separatorText}>ou choisir un magasin démo</Text>
          <View style={styles.separatorLine} />
        </View>

        {DEMO_STORES.map((store) => (
          <TouchableOpacity
            key={store.id}
            style={styles.demoStore}
            onPress={() => handleStoreSelected(store.id)}
            disabled={isLoading}
          >
            <Text style={styles.demoStoreName}>{store.name}</Text>
            <Text style={styles.demoStoreArrow}>›</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.footer}>
        En continuant, vous acceptez nos{' '}
        <Text style={styles.footerLink}>conditions d'utilisation</Text>
      </Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'space-between', paddingVertical: 60 },
  logoSection: { alignItems: 'center', gap: 8 },
  logo: { fontSize: 36, color: '#fff', fontFamily: typography.bold, letterSpacing: 1 },
  tagline: { fontSize: 16, color: 'rgba(255,255,255,0.8)', fontFamily: typography.regular },
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 24,
    borderRadius: 20,
    padding: 28,
    gap: 16,
  },
  cardTitle: { fontSize: 22, fontFamily: typography.bold, color: colors.text, textAlign: 'center' },
  cardSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    fontFamily: typography.regular,
  },
  scanBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  scanBtnIcon: { fontSize: 20 },
  scanBtnText: { color: '#fff', fontSize: 16, fontFamily: typography.semiBold },
  separator: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  separatorLine: { flex: 1, height: 1, backgroundColor: colors.border },
  separatorText: { fontSize: 12, color: colors.textSecondary, fontFamily: typography.regular },
  demoStore: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  demoStoreName: { fontSize: 14, fontFamily: typography.medium, color: colors.text },
  demoStoreArrow: { fontSize: 18, color: colors.textSecondary },
  footer: { textAlign: 'center', color: 'rgba(255,255,255,0.6)', fontSize: 12, paddingHorizontal: 32 },
  footerLink: { textDecorationLine: 'underline' },
  qrOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  qrFrame: {
    width: 240,
    height: 240,
    borderWidth: 3,
    borderColor: '#fff',
    borderRadius: 16,
    backgroundColor: 'transparent',
  },
  qrHint: { color: '#fff', fontSize: 15, fontFamily: typography.regular, textAlign: 'center', paddingHorizontal: 40 },
  cancelBtn: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10, paddingHorizontal: 24, paddingVertical: 12 },
  cancelText: { color: '#fff', fontSize: 15, fontFamily: typography.medium },
});
