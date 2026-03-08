import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { formatPrice } from '../utils/formatters';
import { colors, typography } from '../utils/theme';

interface Product {
  name: string;
  brand: string | null;
  price: number;
  salePrice: number | null;
  colors: string[];
  thumbnailUrl: string | null;
  imageUrls: string[];
}

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const imageUri = product.thumbnailUrl ?? product.imageUrls[0];
  const hasSale = product.salePrice !== null && product.salePrice < product.price;

  return (
    <View style={styles.card}>
      {imageUri && (
        <Image
          source={{ uri: imageUri }}
          style={styles.image}
          contentFit="cover"
          transition={150}
        />
      )}
      <View style={styles.info}>
        {product.brand && <Text style={styles.brand}>{product.brand}</Text>}
        <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
        <View style={styles.priceRow}>
          <Text style={[styles.price, hasSale && styles.salePrice]}>
            {formatPrice(hasSale ? product.salePrice! : product.price)}
          </Text>
          {hasSale && (
            <Text style={styles.originalPrice}>{formatPrice(product.price)}</Text>
          )}
        </View>
        {product.colors.length > 0 && (
          <Text style={styles.colors}>{product.colors.join(' · ')}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 14,
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  image: {
    width: 80,
    height: 100,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  info: { flex: 1, justifyContent: 'center', gap: 4 },
  brand: {
    fontSize: 11,
    color: colors.textSecondary,
    fontFamily: typography.medium,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  name: {
    fontSize: 16,
    fontFamily: typography.semiBold,
    color: colors.text,
  },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  price: {
    fontSize: 18,
    fontFamily: typography.bold,
    color: colors.text,
  },
  salePrice: { color: '#E53E3E' },
  originalPrice: {
    fontSize: 14,
    color: colors.textSecondary,
    fontFamily: typography.regular,
    textDecorationLine: 'line-through',
  },
  colors: {
    fontSize: 12,
    color: colors.textSecondary,
    fontFamily: typography.regular,
    textTransform: 'capitalize',
  },
});
