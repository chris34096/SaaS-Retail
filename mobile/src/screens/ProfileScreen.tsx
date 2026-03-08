/**
 * ProfileScreen — Mon profil stylistique IA
 *
 * Visualisation du profil construit par l'IA :
 * - Score de confiance (jauge de progression)
 * - Couleurs dominantes (palette)
 * - Personas stylistiques (tags)
 * - Budget habituel
 * - Marques affines
 * - Statistiques d'interactions
 */

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { profileApi } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { formatPrice } from '../utils/formatters';
import { colors, typography } from '../utils/theme';

const COLOR_MAP: Record<string, string> = {
  navy: '#001F5B', white: '#FFFFFF', black: '#111111', beige: '#D4B896',
  camel: '#C19A6B', grey: '#9CA3AF', red: '#DC2626', green: '#16A34A',
  blue: '#2563EB', pink: '#EC4899', burgundy: '#800020', cream: '#FFFDD0',
  olive: '#6B7F3A', brown: '#92400E', yellow: '#CA8A04', orange: '#EA580C',
};

interface StyleProfile {
  dominantColors: Array<{ color: string; weight: number }>;
  stylePersonas: string[];
  priceRangeLow: number | null;
  priceRangeHigh: number | null;
  brandAffinities: Array<{ brand: string; score: number }>;
  confidenceScore: number;
  totalInteractions: number;
}

interface CustomerStats {
  savedOutfits: number;
  scans: number;
  votes: number;
  purchases: number;
}

export default function ProfileScreen() {
  const { customer, logout } = useAuthStore();
  const [profile, setProfile] = useState<StyleProfile | null>(null);
  const [stats, setStats] = useState<CustomerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const [meRes, profileRes] = await Promise.all([
        profileApi.getMe(),
        profileApi.getStyleProfile(),
      ]);
      setStats(meRes.data.customer._count);
      setProfile(profileRes.data.profile);
    } catch {
      // silent
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchProfile(); }, [fetchProfile]));

  const handleLogout = () => {
    Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: logout },
    ]);
  };

  if (loading) return <View style={styles.center}><ActivityIndicator color={colors.primary} size="large" /></View>;

  const confidencePct = Math.round((profile?.confidenceScore ?? 0) * 100);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchProfile(); }} />}
    >
      {/* Header */}
      <LinearGradient colors={['#4F46E5', '#7C3AED']} style={styles.headerGradient}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarLetter}>
            {customer?.firstName?.[0] ?? customer?.email?.[0] ?? '?'}
          </Text>
        </View>
        <Text style={styles.displayName}>
          {customer?.firstName
            ? `${customer.firstName} ${customer.lastName ?? ''}`.trim()
            : customer?.email ?? 'Visiteur anonyme'}
        </Text>
        {customer?.isAnonymous && (
          <Text style={styles.anonymousTag}>Session invité</Text>
        )}
      </LinearGradient>

      {/* Stats */}
      {stats && (
        <View style={styles.statsRow}>
          <StatBox label="Scans" value={stats.scans} emoji="📷" />
          <StatBox label="Tenues" value={stats.savedOutfits} emoji="❤️" />
          <StatBox label="Achats" value={stats.purchases} emoji="🛍️" />
          <StatBox label="Votes" value={stats.votes} emoji="👍" />
        </View>
      )}

      {/* Style Profile */}
      {!profile ? (
        <View style={styles.emptyProfile}>
          <Text style={styles.emptyEmoji}>🤖</Text>
          <Text style={styles.emptyTitle}>Profil en construction</Text>
          <Text style={styles.emptyText}>
            Scannez des articles et notez des tenues pour que l'IA construise votre profil stylistique unique
          </Text>
        </View>
      ) : (
        <>
          {/* Confidence gauge */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Précision du profil</Text>
            <View style={styles.gaugeTrack}>
              <View style={[styles.gaugeFill, { width: `${confidencePct}%` }]} />
            </View>
            <Text style={styles.gaugeLabel}>{confidencePct}% — {getConfidenceLabel(confidencePct)}</Text>
          </View>

          {/* Color palette */}
          {profile.dominantColors.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Votre palette de couleurs</Text>
              <View style={styles.colorPalette}>
                {profile.dominantColors.slice(0, 8).map(({ color, weight }) => (
                  <View key={color} style={styles.colorItem}>
                    <View style={[
                      styles.colorSwatch,
                      { backgroundColor: COLOR_MAP[color.toLowerCase()] ?? '#E5E7EB' },
                      color.toLowerCase() === 'white' && styles.swatchBorder,
                    ]} />
                    <Text style={styles.colorLabel}>{color}</Text>
                    <Text style={styles.colorWeight}>{Math.round(weight * 100)}%</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Style personas */}
          {profile.stylePersonas.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Votre style</Text>
              <View style={styles.tagRow}>
                {profile.stylePersonas.map((persona) => (
                  <View key={persona} style={styles.tag}>
                    <Text style={styles.tagText}>{persona}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Budget */}
          {profile.priceRangeLow !== null && profile.priceRangeHigh !== null && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Budget habituel</Text>
              <Text style={styles.budgetText}>
                {formatPrice(profile.priceRangeLow)} – {formatPrice(profile.priceRangeHigh)}
              </Text>
            </View>
          )}

          {/* Brand affinities */}
          {profile.brandAffinities.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Vos marques préférées</Text>
              {profile.brandAffinities.slice(0, 5).map(({ brand, score }) => (
                <View key={brand} style={styles.brandRow}>
                  <Text style={styles.brandName}>{brand}</Text>
                  <View style={styles.brandScoreTrack}>
                    <View style={[styles.brandScoreFill, { width: `${score * 100}%` }]} />
                  </View>
                </View>
              ))}
            </View>
          )}
        </>
      )}

      {/* Logout */}
      {!customer?.isAnonymous && (
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Se déconnecter</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

function StatBox({ label, value, emoji }: { label: string; value: number; emoji: string }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statEmoji}>{emoji}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function getConfidenceLabel(pct: number): string {
  if (pct < 20) return 'En démarrage';
  if (pct < 50) return 'En apprentissage';
  if (pct < 80) return 'Bonne précision';
  return 'Très précis';
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scroll: { paddingBottom: 60 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerGradient: { paddingTop: 60, paddingBottom: 32, alignItems: 'center', gap: 10 },
  avatarCircle: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarLetter: { fontSize: 30, color: '#fff', fontFamily: typography.bold, textTransform: 'uppercase' },
  displayName: { fontSize: 20, color: '#fff', fontFamily: typography.bold },
  anonymousTag: {
    backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 6,
    paddingHorizontal: 10, paddingVertical: 4,
    color: '#fff', fontSize: 12, fontFamily: typography.regular,
  },
  statsRow: {
    flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  statBox: { flex: 1, alignItems: 'center', gap: 4 },
  statEmoji: { fontSize: 20 },
  statValue: { fontSize: 20, fontFamily: typography.bold, color: colors.text },
  statLabel: { fontSize: 11, color: colors.textSecondary, fontFamily: typography.regular },
  section: { padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  sectionTitle: { fontSize: 14, fontFamily: typography.semiBold, color: colors.textSecondary, marginBottom: 14, textTransform: 'uppercase', letterSpacing: 0.5 },
  gaugeTrack: { height: 10, backgroundColor: colors.border, borderRadius: 5, overflow: 'hidden' },
  gaugeFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 5 },
  gaugeLabel: { fontSize: 13, color: colors.textSecondary, fontFamily: typography.regular, marginTop: 8 },
  colorPalette: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  colorItem: { alignItems: 'center', gap: 4 },
  colorSwatch: { width: 44, height: 44, borderRadius: 22 },
  swatchBorder: { borderWidth: 1, borderColor: colors.border },
  colorLabel: { fontSize: 11, color: colors.text, fontFamily: typography.medium, textTransform: 'capitalize' },
  colorWeight: { fontSize: 10, color: colors.textSecondary },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: {
    backgroundColor: colors.primaryLight, borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 7,
  },
  tagText: { fontSize: 13, color: colors.primary, fontFamily: typography.medium, textTransform: 'capitalize' },
  budgetText: { fontSize: 22, fontFamily: typography.bold, color: colors.text },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  brandName: { width: 100, fontSize: 13, fontFamily: typography.medium, color: colors.text },
  brandScoreTrack: { flex: 1, height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden' },
  brandScoreFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 3 },
  emptyProfile: { padding: 32, alignItems: 'center', gap: 12 },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { fontSize: 18, fontFamily: typography.bold, color: colors.text },
  emptyText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  logoutBtn: { margin: 24, padding: 14, alignItems: 'center', borderRadius: 10, borderWidth: 1, borderColor: colors.border },
  logoutText: { color: colors.error, fontFamily: typography.medium, fontSize: 15 },
});
