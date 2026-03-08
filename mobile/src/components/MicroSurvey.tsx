/**
 * MicroSurvey — Micro-sondage rapide après un vote négatif ou abandon
 *
 * Apparaît en bottom sheet non-bloquant.
 * 4 options d'abandon + champ libre optionnel.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { surveyApi } from '../services/api';
import { colors, typography } from '../utils/theme';

interface MicroSurveyProps {
  outfitId: string;
  onDismiss: () => void;
}

const ABANDON_OPTIONS = [
  { id: 'price', emoji: '💸', label: 'Prix trop élevé' },
  { id: 'size', emoji: '📏', label: 'Pas ma taille' },
  { id: 'style', emoji: '🎨', label: 'Style ne me convient pas' },
  { id: 'found_better', emoji: '👀', label: 'J\'ai trouvé mieux ailleurs' },
] as const;

export function MicroSurvey({ outfitId, onDismiss }: MicroSurveyProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSelect = async (optionId: string) => {
    setSelected(optionId);
    setSubmitted(true);

    try {
      // Find active survey and respond
      const { data } = await surveyApi.getPending();
      if (data.survey) {
        await surveyApi.respond(data.survey.id, optionId, outfitId);
      }
    } catch {
      // Silent fail — analytics data is best-effort
    }

    setTimeout(onDismiss, 1200);
  };

  return (
    <View style={styles.overlay}>
      <View style={styles.sheet}>
        {!submitted ? (
          <>
            <Text style={styles.question}>
              Qu'est-ce qui vous a fait hésiter ?
            </Text>
            <Text style={styles.subtitle}>
              Votre réponse améliore nos suggestions (2 secondes)
            </Text>
            <View style={styles.options}>
              {ABANDON_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={styles.option}
                  onPress={() => handleSelect(option.id)}
                >
                  <Text style={styles.optionEmoji}>{option.emoji}</Text>
                  <Text style={styles.optionLabel}>{option.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.skipBtn} onPress={onDismiss}>
              <Text style={styles.skipText}>Passer</Text>
            </TouchableOpacity>
          </>
        ) : (
          <View style={styles.thankYou}>
            <Text style={styles.thankYouEmoji}>🙏</Text>
            <Text style={styles.thankYouText}>Merci pour votre retour !</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  question: {
    fontSize: 18,
    fontFamily: typography.bold,
    color: colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
    fontFamily: typography.regular,
  },
  options: { gap: 10 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F8F8F8',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  optionEmoji: { fontSize: 22 },
  optionLabel: {
    fontSize: 15,
    fontFamily: typography.regular,
    color: colors.text,
  },
  skipBtn: { alignItems: 'center', marginTop: 16 },
  skipText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontFamily: typography.regular,
  },
  thankYou: { alignItems: 'center', paddingVertical: 20, gap: 12 },
  thankYouEmoji: { fontSize: 48 },
  thankYouText: {
    fontSize: 18,
    fontFamily: typography.semiBold,
    color: colors.text,
  },
});
