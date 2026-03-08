/**
 * SavedOutfitsScreen — Mes tenues sauvegardées
 *
 * Grille de tenues avec :
 * - Image composite (première pièce en hero)
 * - Nom de la tenue + occasion + prix total
 * - Swipe to delete
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { outfitApi } from '../services/api';
import { formatPrice } from '../utils/formatters';
import { colors, typography } from '../utils/theme';

interface SavedOutfit {
  id: string;
  outfitName: string;
  occasion: string;
  season: string;
  totalPrice: number;
  voteScore: number;
  savedAt: string;
  items: Array<{
    product: {
      imageUrls: string[];
      thumbnailUrl: string | null;
      name: string;
    };
  }>;
}

export default function SavedOutfitsScreen() {
  const navigation = useNavigation<any>();
  const [outfits, setOutfits] = useState<SavedOutfit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSaved = useCallback(async () => {
    try {
      const { data } = await outfitApi.getSaved();
      setOutfits(data.outfits);
    } catch {
      // silent
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Refetch when screen comes into focus (after saving from OutfitScreen)
  useFocusEffect(useCallback(() => { fetchSaved(); }, [fetchSaved]));

  const handleUnsave = useCallback(async (outfitId: string) => {
    Alert.alert('Supprimer', 'Retirer cette tenue de vos sauvegardes ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await outfitApi.unsave(outfitId).catch(() => {});
          setOutfits((prev) => prev.filter((o) => o.id !== outfitId));
        },
      },
    ]);
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (outfits.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyEmoji}>👗</Text>
        <Text style={styles.emptyTitle}>Aucune tenue sauvegardée</Text>
        <Text style={styles.emptySubtitle}>
          Scannez un article en magasin pour générer votre première tenue IA
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Mes tenues ({outfits.length})</Text>
      <FlatList
        data={outfits}
        keyExtractor={(item) => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchSaved(); }} />}
        renderItem={({ item }) => {
          const heroImage = item.items[0]?.product?.thumbnailUrl ?? item.items[0]?.product?.imageUrls[0];
          return (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate('Scan', { screen: 'Outfit', params: { outfit: item } })}
              onLongPress={() => handleUnsave(item.id)}
              activeOpacity={0.85}
            >
              {heroImage ? (
                <Image source={{ uri: heroImage }} style={styles.cardImage} contentFit="cover" />
              ) : (
                <View style={[styles.cardImage, styles.imagePlaceholder]}>
                  <Text style={{ fontSize: 40 }}>👗</Text>
                </View>
              )}
              <View style={styles.cardInfo}>
                <Text style={styles.occasionText}>{item.occasion}</Text>
                <Text style={styles.outfitName} numberOfLines={2}>{item.outfitName}</Text>
                <View style={styles.cardBottom}>
                  <Text style={styles.price}>{formatPrice(item.totalPrice)}</Text>
                  <Text style={styles.voteScore}>👍 {item.voteScore}</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    fontSize: 22,
    fontFamily: typography.bold,
    color: colors.text,
    padding: 20,
    paddingBottom: 12,
  },
  list: { paddingHorizontal: 12, paddingBottom: 40 },
  row: { gap: 12, marginBottom: 12 },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardImage: { width: '100%', aspectRatio: 0.75 },
  imagePlaceholder: { backgroundColor: '#F0F0F0', alignItems: 'center', justifyContent: 'center' },
  cardInfo: { padding: 10, gap: 3 },
  occasionText: {
    fontSize: 10,
    color: colors.primary,
    fontFamily: typography.medium,
    textTransform: 'capitalize',
  },
  outfitName: { fontSize: 13, fontFamily: typography.semiBold, color: colors.text, lineHeight: 18 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  price: { fontSize: 13, fontFamily: typography.bold, color: colors.text },
  voteScore: { fontSize: 11, color: colors.textSecondary },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 12 },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: { fontSize: 20, fontFamily: typography.bold, color: colors.text, textAlign: 'center' },
  emptySubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    fontFamily: typography.regular,
  },
});
