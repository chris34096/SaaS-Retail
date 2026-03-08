/**
 * ScanScreen — Écran principal de scan code-barres
 *
 * Flux :
 *   1. Caméra en mode scan
 *   2. Détection barcode → lookup produit
 *   3. Affiche fiche produit (prix, zone, stock)
 *   4. Bouton "Voir la tenue IA" → génère outfit
 *   5. Transition vers OutfitScreen
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Vibration,
  Alert,
} from 'react-native';
import { Camera, CameraView } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { scanApi, outfitApi } from '../services/api';
import { useSessionId } from '../hooks/useSessionId';
import { ProductCard } from '../components/ProductCard';
import { colors, typography } from '../utils/theme';

type ScanState = 'scanning' | 'loading' | 'product' | 'generating';

interface Product {
  id: string;
  name: string;
  brand: string | null;
  price: number;
  salePrice: number | null;
  colors: string[];
  imageUrls: string[];
  thumbnailUrl: string | null;
  hasStock: boolean;
  zone: { name: string; floor: number } | null;
}

export default function ScanScreen() {
  const navigation = useNavigation<any>();
  const sessionId = useSessionId();

  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanState, setScanState] = useState<ScanState>('scanning');
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);

  const lastScannedRef = useRef<string | null>(null);
  const dwellStartRef = useRef<number | null>(null);

  useEffect(() => {
    Camera.requestCameraPermissionsAsync().then(({ status }) => {
      setHasPermission(status === 'granted');
    });
  }, []);

  const handleBarCodeScanned = useCallback(
    async ({ data: barcode }: { data: string }) => {
      // Debounce: ignore if same barcode re-scanned
      if (lastScannedRef.current === barcode || scanState !== 'scanning') return;
      lastScannedRef.current = barcode;

      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setScanState('loading');
      setError(null);

      try {
        const { data } = await scanApi.lookup(barcode, sessionId);
        setProduct(data.product);
        setScanState('product');
        dwellStartRef.current = Date.now();
      } catch (err: any) {
        const msg =
          err?.response?.data?.error ?? 'Produit non trouvé dans ce magasin';
        setError(msg);
        setScanState('scanning');
        lastScannedRef.current = null;
      }
    },
    [scanState, sessionId],
  );

  const handleGenerateOutfit = useCallback(async () => {
    if (!product) return;

    // Track dwell time before generating outfit
    if (dwellStartRef.current) {
      const dwellTimeMs = Date.now() - dwellStartRef.current;
      scanApi.trackDwell(product.id, dwellTimeMs, sessionId).catch(() => {});
    }

    setScanState('generating');

    try {
      const { data } = await outfitApi.generate(product.id);
      navigation.navigate('Outfit', { outfit: data.outfit });
    } catch (err: any) {
      Alert.alert(
        'Génération impossible',
        err?.response?.data?.error ?? 'Une erreur est survenue',
        [{ text: 'OK', onPress: () => setScanState('product') }],
      );
    }
  }, [product, sessionId, navigation]);

  const handleReset = useCallback(() => {
    setScanState('scanning');
    setProduct(null);
    setError(null);
    lastScannedRef.current = null;
  }, []);

  if (hasPermission === null) return <View style={styles.container} />;

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.permissionText}>
          Autorisez l'accès à la caméra pour scanner des articles
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Camera viewfinder */}
      {(scanState === 'scanning' || scanState === 'loading') && (
        <CameraView
          style={StyleSheet.absoluteFillObject}
          facing="back"
          onBarcodeScanned={scanState === 'scanning' ? handleBarCodeScanned : undefined}
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'qr'] }}
        >
          {/* Scan overlay */}
          <View style={styles.overlay}>
            <View style={styles.scanFrame} />
            <Text style={styles.scanHint}>
              {scanState === 'loading' ? 'Recherche...' : 'Scannez l\'étiquette du vêtement'}
            </Text>
            {scanState === 'loading' && (
              <ActivityIndicator color={colors.primary} size="large" style={{ marginTop: 16 }} />
            )}
          </View>
        </CameraView>
      )}

      {/* Product sheet */}
      {(scanState === 'product' || scanState === 'generating') && product && (
        <View style={styles.productSheet}>
          <ProductCard product={product} />

          {product.zone && (
            <View style={styles.locationBadge}>
              <Text style={styles.locationText}>
                📍 {product.zone.name}
                {product.zone.floor > 0 ? ` · Niveau ${product.zone.floor}` : ''}
              </Text>
            </View>
          )}

          {!product.hasStock && (
            <Text style={styles.outOfStock}>Stock épuisé dans ce magasin</Text>
          )}

          <TouchableOpacity
            style={[styles.outfitButton, scanState === 'generating' && styles.buttonDisabled]}
            onPress={handleGenerateOutfit}
            disabled={scanState === 'generating'}
          >
            {scanState === 'generating' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.outfitButtonText}>✨ Créer la tenue complète</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
            <Text style={styles.resetText}>Scanner un autre article</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Error toast */}
      {error && (
        <View style={styles.errorToast}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrame: {
    width: 260,
    height: 160,
    borderWidth: 3,
    borderColor: colors.primary,
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  scanHint: {
    color: '#fff',
    fontSize: 15,
    marginTop: 20,
    fontFamily: typography.regular,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  productSheet: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  locationBadge: {
    backgroundColor: '#F0F4FF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  locationText: {
    fontSize: 13,
    color: colors.primary,
    fontFamily: typography.medium,
  },
  outOfStock: {
    color: '#E53E3E',
    fontSize: 13,
    marginTop: 8,
    fontFamily: typography.regular,
  },
  outfitButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 20,
  },
  buttonDisabled: { opacity: 0.6 },
  outfitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontFamily: typography.semiBold,
  },
  resetButton: {
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 8,
  },
  resetText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontFamily: typography.regular,
  },
  permissionText: {
    color: '#fff',
    textAlign: 'center',
    padding: 32,
    fontSize: 16,
    fontFamily: 'System',
  },
  errorToast: {
    position: 'absolute',
    bottom: 40,
    left: 24,
    right: 24,
    backgroundColor: '#1A1A1A',
    borderRadius: 10,
    padding: 14,
  },
  errorText: { color: '#fff', textAlign: 'center', fontSize: 14 },
});
