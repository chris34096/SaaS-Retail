/**
 * ReceiptScanScreen — Scanner son ticket de caisse
 *
 * Deux modes :
 * 1. Scan QR code sur le ticket → soumet automatiquement
 * 2. Saisie manuelle du numéro de ticket (fallback)
 *
 * Le ticket de caisse est le signal comportemental le plus fort :
 * il confirme les goûts réels du client (achat = validation).
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { CameraView, Camera } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { purchaseApi } from '../services/api';
import { colors, typography } from '../utils/theme';

type Mode = 'choose' | 'scan' | 'manual' | 'success';

export default function ReceiptScanScreen() {
  const navigation = useNavigation();
  const [mode, setMode] = useState<Mode>('choose');
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [receiptNumber, setReceiptNumber] = useState('');
  const [successData, setSuccessData] = useState<{ receiptNumber: string; itemCount: number } | null>(null);

  const handleQRScanned = useCallback(async ({ data }: { data: string }) => {
    // Expected QR format: JSON or custom format from POS
    // styleai-receipt:{receiptNumber}:{itemsJson}
    const match = data.match(/styleai-receipt:(.+)/);
    if (!match) {
      Alert.alert('QR invalide', 'Ce QR code n\'est pas un ticket StyleAI compatible', [
        { text: 'OK', onPress: () => setMode('choose') },
      ]);
      return;
    }

    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    setMode('choose'); // Close camera

    try {
      const payload = JSON.parse(decodeURIComponent(match[1]));
      const { data: result } = await purchaseApi.submitReceipt(payload);
      setSuccessData({ receiptNumber: result.purchase.receiptNumber, itemCount: result.purchase.itemCount });
      setMode('success');
    } catch (err: any) {
      const msg = err?.response?.data?.error ?? 'Impossible d\'enregistrer ce ticket';
      Alert.alert('Erreur', msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleManualSubmit = useCallback(async () => {
    if (!receiptNumber.trim()) return;
    setLoading(true);
    try {
      // Manual mode: minimal payload, the store will match via receipt number
      const { data: result } = await purchaseApi.submitReceipt({
        receiptNumber: receiptNumber.trim(),
        items: [],
        totalAmount: 0,
        purchasedAt: new Date().toISOString(),
      });
      setSuccessData({ receiptNumber: result.purchase.receiptNumber, itemCount: result.purchase.itemCount });
      setMode('success');
    } catch (err: any) {
      Alert.alert('Erreur', err?.response?.data?.error ?? 'Ticket introuvable');
    } finally {
      setLoading(false);
    }
  }, [receiptNumber]);

  const startScan = useCallback(async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    setHasPermission(status === 'granted');
    if (status === 'granted') setMode('scan');
  }, []);

  if (mode === 'scan' && hasPermission) {
    return (
      <View style={{ flex: 1 }}>
        <CameraView
          style={StyleSheet.absoluteFillObject}
          onBarcodeScanned={handleQRScanned}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        />
        <View style={styles.scanOverlay}>
          <View style={styles.scanFrame} />
          <Text style={styles.scanHint}>Pointez vers le QR code sur votre ticket</Text>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => setMode('choose')}>
            <Text style={styles.cancelText}>Annuler</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (mode === 'success' && successData) {
    return (
      <View style={styles.successContainer}>
        <Text style={styles.successEmoji}>🎉</Text>
        <Text style={styles.successTitle}>Ticket enregistré !</Text>
        <Text style={styles.successText}>
          Ticket #{successData.receiptNumber}
        </Text>
        <Text style={styles.successSubtext}>
          Votre profil stylistique a été mis à jour avec vos achats.
          Les prochaines suggestions seront encore plus personnalisées !
        </Text>
        <TouchableOpacity style={styles.doneBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.doneBtnText}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Enregistrer un achat</Text>
      <Text style={styles.subtitle}>
        Scannez votre ticket pour que l'IA apprenne de vos achats et améliore ses suggestions
      </Text>

      {/* QR scan option */}
      <TouchableOpacity style={styles.optionCard} onPress={startScan} disabled={loading}>
        <Text style={styles.optionIcon}>📷</Text>
        <View style={styles.optionText}>
          <Text style={styles.optionTitle}>Scanner le QR du ticket</Text>
          <Text style={styles.optionSub}>Si votre ticket a un QR code StyleAI</Text>
        </View>
        <Text style={styles.optionArrow}>›</Text>
      </TouchableOpacity>

      {/* Manual option */}
      <TouchableOpacity
        style={styles.optionCard}
        onPress={() => setMode('manual')}
        disabled={loading}
      >
        <Text style={styles.optionIcon}>✏️</Text>
        <View style={styles.optionText}>
          <Text style={styles.optionTitle}>Saisir le n° de ticket</Text>
          <Text style={styles.optionSub}>Entrez le numéro manuellement</Text>
        </View>
        <Text style={styles.optionArrow}>›</Text>
      </TouchableOpacity>

      {/* Manual form */}
      {mode === 'manual' && (
        <View style={styles.manualForm}>
          <Text style={styles.inputLabel}>Numéro de ticket</Text>
          <TextInput
            style={styles.input}
            value={receiptNumber}
            onChangeText={setReceiptNumber}
            placeholder="ex: REC-2024-00421"
            autoCapitalize="characters"
            autoFocus
          />
          <TouchableOpacity style={styles.submitBtn} onPress={handleManualSubmit} disabled={loading || !receiptNumber.trim()}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Enregistrer</Text>}
          </TouchableOpacity>
        </View>
      )}

      {loading && mode !== 'manual' && (
        <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 32 }} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 24, backgroundColor: '#fff', gap: 16 },
  title: { fontSize: 24, fontFamily: typography.bold, color: colors.text },
  subtitle: { fontSize: 14, color: colors.textSecondary, lineHeight: 20, fontFamily: typography.regular },
  optionCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    padding: 18, backgroundColor: colors.surface,
    borderRadius: 14, borderWidth: 1, borderColor: colors.border,
  },
  optionIcon: { fontSize: 28 },
  optionText: { flex: 1 },
  optionTitle: { fontSize: 15, fontFamily: typography.semiBold, color: colors.text },
  optionSub: { fontSize: 12, color: colors.textSecondary, fontFamily: typography.regular, marginTop: 2 },
  optionArrow: { fontSize: 22, color: colors.textSecondary },
  manualForm: { gap: 12, backgroundColor: colors.surface, padding: 18, borderRadius: 14 },
  inputLabel: { fontSize: 13, fontFamily: typography.medium, color: colors.text },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 10,
    paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 15, fontFamily: typography.regular, color: colors.text, backgroundColor: '#fff',
  },
  submitBtn: {
    backgroundColor: colors.primary, borderRadius: 10,
    paddingVertical: 14, alignItems: 'center',
  },
  submitText: { color: '#fff', fontFamily: typography.semiBold, fontSize: 15 },
  scanOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24 },
  scanFrame: { width: 260, height: 260, borderWidth: 3, borderColor: '#fff', borderRadius: 16 },
  scanHint: { color: '#fff', fontSize: 15, fontFamily: typography.regular, textAlign: 'center', paddingHorizontal: 40 },
  cancelBtn: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10, paddingHorizontal: 24, paddingVertical: 12 },
  cancelText: { color: '#fff', fontSize: 15, fontFamily: typography.medium },
  successContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16, backgroundColor: '#fff' },
  successEmoji: { fontSize: 72 },
  successTitle: { fontSize: 26, fontFamily: typography.bold, color: colors.text },
  successText: { fontSize: 16, color: colors.textSecondary, fontFamily: typography.medium },
  successSubtext: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  doneBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 40, paddingVertical: 14, marginTop: 8 },
  doneBtnText: { color: '#fff', fontSize: 16, fontFamily: typography.semiBold },
});
