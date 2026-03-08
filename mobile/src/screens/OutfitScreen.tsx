/**
 * OutfitScreen — Affichage de la tenue générée par l'IA
 *
 * Fonctionnalités :
 * - Liste des pièces avec prix et localisation en magasin
 * - Bouton Sauvegarder (coeur)
 * - Système de vote 👍 / 👎
 * - Explication IA de la tenue (rationale)
 * - Prix total de la tenue
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Share,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useNavigation, useRoute } from '@react-navigation/native';
import { outfitApi } from '../services/api';
import { colors, typography } from '../utils/theme';
import { MicroSurvey } from '../components/MicroSurvey';
import { formatPrice } from '../utils/formatters';

interface OutfitItem {
  role: string;
  reason?: string;
  product: {
    id: string;
    name: string;
    brand: string | null;
    price: number;
    salePrice: number | null;
    colors: string[];
    imageUrls: string[];
    zone: { name: string; floor: number } | null;
  };
}

interface Outfit {
  id: string;
  name: string;
  rationale: string;
  occasion: string;
  season: string;
  totalPrice: number;
  voteScore: number;
  items: OutfitItem[];
}

const ROLE_LABELS: Record<string, string> = {
  HERO: 'Pièce principale',
  TOP: 'Haut',
  BOTTOM: 'Bas',
  DRESS: 'Robe',
  OUTERWEAR: 'Veste / Manteau',
  SHOES: 'Chaussures',
  BAG: 'Sac',
  ACCESSORY: 'Accessoire',
};

export default function OutfitScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const outfit: Outfit = route.params.outfit;

  const [saved, setSaved] = useState(false);
  const [vote, setVote] = useState<'UP' | 'DOWN' | null>(null);
  const [voteScore, setVoteScore] = useState(outfit.voteScore);
  const [showSurvey, setShowSurvey] = useState(false);

  const handleSave = useCallback(async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      if (saved) {
        await outfitApi.unsave(outfit.id);
        setSaved(false);
      } else {
        await outfitApi.save(outfit.id);
        setSaved(true);
      }
    } catch {
      Alert.alert('Erreur', 'Impossible de sauvegarder la tenue');
    }
  }, [saved, outfit.id]);

  const handleVote = useCallback(
    async (value: 'UP' | 'DOWN') => {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const previousVote = vote;
      const previousScore = voteScore;

      // Optimistic update
      if (vote === value) {
        setVote(null);
        setVoteScore((s) => s + (value === 'UP' ? -1 : 1));
      } else {
        const delta = vote ? (value === 'UP' ? 2 : -2) : (value === 'UP' ? 1 : -1);
        setVote(value);
        setVoteScore((s) => s + delta);
      }

      try {
        await outfitApi.vote(outfit.id, value);
        // Show survey after a dislike (to capture abandon reason)
        if (value === 'DOWN' && previousVote !== 'DOWN') {
          setTimeout(() => setShowSurvey(true), 1000);
        }
      } catch {
        // Rollback on error
        setVote(previousVote);
        setVoteScore(previousScore);
      }
    },
    [vote, voteScore, outfit.id],
  );

  const handleShare = useCallback(async () => {
    await Share.share({
      message: `Je viens de créer une tenue "${outfit.name}" — StyleAI`,
      title: outfit.name,
    });
  }, [outfit.name]);

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.outfitMeta}>
            <Text style={styles.occasionBadge}>
              {outfit.occasion} · {outfit.season}
            </Text>
            <Text style={styles.outfitName}>{outfit.name}</Text>
            <Text style={styles.rationale}>{outfit.rationale}</Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity onPress={handleSave} style={styles.actionBtn}>
              <Text style={styles.actionIcon}>{saved ? '❤️' : '🤍'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleShare} style={styles.actionBtn}>
              <Text style={styles.actionIcon}>↗️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Vote bar */}
        <View style={styles.voteBar}>
          <TouchableOpacity
            onPress={() => handleVote('UP')}
            style={[styles.voteBtn, vote === 'UP' && styles.voteBtnActive]}
          >
            <Text style={styles.voteIcon}>👍</Text>
            <Text style={styles.voteLabel}>J'adore</Text>
          </TouchableOpacity>

          <View style={styles.voteScoreContainer}>
            <Text style={[styles.voteScore, voteScore > 0 ? styles.positive : styles.neutral]}>
              {voteScore > 0 ? '+' : ''}{voteScore}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => handleVote('DOWN')}
            style={[styles.voteBtn, vote === 'DOWN' && styles.voteBtnActive]}
          >
            <Text style={styles.voteIcon}>👎</Text>
            <Text style={styles.voteLabel}>Pas pour moi</Text>
          </TouchableOpacity>
        </View>

        {/* Outfit items */}
        <Text style={styles.sectionTitle}>Les pièces de la tenue</Text>

        {outfit.items.map((item, index) => (
          <View key={`${item.product.id}-${index}`} style={styles.itemCard}>
            <Image
              source={{ uri: item.product.imageUrls[0] }}
              style={styles.itemImage}
              contentFit="cover"
              transition={200}
            />
            <View style={styles.itemInfo}>
              <View style={styles.itemRoleBadge}>
                <Text style={styles.itemRoleText}>{ROLE_LABELS[item.role] ?? item.role}</Text>
              </View>
              <Text style={styles.itemName}>{item.product.name}</Text>
              {item.product.brand && (
                <Text style={styles.itemBrand}>{item.product.brand}</Text>
              )}
              <View style={styles.itemBottom}>
                <Text style={styles.itemPrice}>
                  {item.product.salePrice
                    ? formatPrice(item.product.salePrice)
                    : formatPrice(item.product.price)}
                  {item.product.salePrice && (
                    <Text style={styles.originalPrice}> {formatPrice(item.product.price)}</Text>
                  )}
                </Text>
                {item.product.zone && (
                  <Text style={styles.itemZone}>
                    📍 {item.product.zone.name}
                  </Text>
                )}
              </View>
              {item.reason && (
                <Text style={styles.itemReason}>"{item.reason}"</Text>
              )}
            </View>
          </View>
        ))}

        {/* Total */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Total de la tenue</Text>
          <Text style={styles.totalPrice}>{formatPrice(outfit.totalPrice)}</Text>
        </View>
      </ScrollView>

      {/* Micro-survey overlay */}
      {showSurvey && (
        <MicroSurvey
          onDismiss={() => setShowSurvey(false)}
          outfitId={outfit.id}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scroll: { paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    padding: 20,
    paddingBottom: 12,
    gap: 12,
  },
  outfitMeta: { flex: 1 },
  occasionBadge: {
    fontSize: 12,
    color: colors.primary,
    fontFamily: typography.medium,
    textTransform: 'capitalize',
    marginBottom: 4,
  },
  outfitName: {
    fontSize: 22,
    fontFamily: typography.bold,
    color: colors.text,
    marginBottom: 6,
  },
  rationale: {
    fontSize: 14,
    color: colors.textSecondary,
    fontFamily: typography.regular,
    lineHeight: 20,
  },
  headerActions: { gap: 8 },
  actionBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: '#F5F5F5',
  },
  actionIcon: { fontSize: 20 },
  voteBar: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 20,
    backgroundColor: '#F8F8F8',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  voteBtn: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  voteBtnActive: { backgroundColor: '#E8F0FE' },
  voteIcon: { fontSize: 24 },
  voteLabel: { fontSize: 12, color: colors.textSecondary, fontFamily: typography.regular },
  voteScoreContainer: { alignItems: 'center' },
  voteScore: { fontSize: 24, fontFamily: typography.bold },
  positive: { color: colors.primary },
  neutral: { color: colors.textSecondary },
  sectionTitle: {
    fontSize: 16,
    fontFamily: typography.semiBold,
    color: colors.text,
    marginHorizontal: 20,
    marginBottom: 12,
  },
  itemCard: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 12,
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  itemImage: { width: 100, height: 120 },
  itemInfo: { flex: 1, padding: 12 },
  itemRoleBadge: {
    backgroundColor: '#EEF2FF',
    alignSelf: 'flex-start',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginBottom: 6,
  },
  itemRoleText: { fontSize: 10, color: colors.primary, fontFamily: typography.medium },
  itemName: { fontSize: 14, fontFamily: typography.semiBold, color: colors.text, marginBottom: 2 },
  itemBrand: { fontSize: 12, color: colors.textSecondary, fontFamily: typography.regular, marginBottom: 6 },
  itemBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  itemPrice: { fontSize: 15, fontFamily: typography.bold, color: colors.text },
  originalPrice: { fontSize: 12, color: colors.textSecondary, textDecorationLine: 'line-through' },
  itemZone: { fontSize: 11, color: colors.textSecondary, fontFamily: typography.regular },
  itemReason: { fontSize: 12, color: colors.textSecondary, fontFamily: typography.regularItalic, lineHeight: 16 },
  totalCard: {
    margin: 20,
    padding: 16,
    backgroundColor: colors.primary,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: { fontSize: 14, color: '#fff', fontFamily: typography.medium },
  totalPrice: { fontSize: 22, color: '#fff', fontFamily: typography.bold },
});
