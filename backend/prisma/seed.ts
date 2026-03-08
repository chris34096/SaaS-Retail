/**
 * Seed — Données de démo complètes
 *
 * Crée :
 * - 1 magasin avec 4 zones
 * - 25 produits avec attributs style réalistes
 * - 2 surveys d'abandon
 * - 1 compte staff manager
 * - 3 clients avec historique d'interactions
 */

import { PrismaClient, ProductCategory, Gender } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding StyleAI demo data...');

  // ─── Store ──────────────────────────────────────────────────────────────────
  const store = await prisma.store.upsert({
    where: { slug: 'stylestore-paris-marais' },
    update: {},
    create: {
      id: '550e8400-e29b-41d4-a716-446655440001',
      name: 'StyleStore Paris Marais',
      slug: 'stylestore-paris-marais',
      address: '42 Rue des Francs-Bourgeois',
      city: 'Paris',
      country: 'FR',
      apiKey: 'sk-store-demo-paris-marais-001',
      subscriptionPlan: 'GROWTH',
    },
  });

  console.log(`✓ Store: ${store.name}`);

  // ─── Zones ──────────────────────────────────────────────────────────────────
  const zones = await Promise.all([
    prisma.storeZone.upsert({
      where: { id: 'zone-01' },
      update: {},
      create: { id: 'zone-01', storeId: store.id, name: 'Rayon Femme', floor: 0 },
    }),
    prisma.storeZone.upsert({
      where: { id: 'zone-02' },
      update: {},
      create: { id: 'zone-02', storeId: store.id, name: 'Rayon Denim', floor: 0 },
    }),
    prisma.storeZone.upsert({
      where: { id: 'zone-03' },
      update: {},
      create: { id: 'zone-03', storeId: store.id, name: 'Chaussures & Accessoires', floor: 1 },
    }),
    prisma.storeZone.upsert({
      where: { id: 'zone-04' },
      update: {},
      create: { id: 'zone-04', storeId: store.id, name: 'Outerwear', floor: 0 },
    }),
  ]);

  console.log(`✓ Zones: ${zones.map((z) => z.name).join(', ')}`);

  // ─── Products ────────────────────────────────────────────────────────────────
  const products = [
    // TOPS
    {
      id: 'prod-001', sku: 'TOP-MOH-001', barcode: '3400936000049',
      name: 'Pull mohair col rond', brand: 'Zara', category: 'TOPS' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['cream', 'navy', 'camel'],
      sizes: ['XS', 'S', 'M', 'L'], price: 79.95,
      tags: ['mohair', 'casual', 'cozy', 'autumn'],
      styleAttributes: { fit: 'relaxed', neckline: 'round', length: 'hip' },
      stockBySize: { XS: 2, S: 5, M: 3, L: 1 },
      zoneId: zones[0].id,
      imageUrls: ['https://placehold.co/400x500/f5f0eb/333?text=Pull+mohair'],
    },
    {
      id: 'prod-002', sku: 'TOP-TAN-001', barcode: '3400936000056',
      name: 'Tank top côtelé', brand: '& Other Stories', category: 'TOPS' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['white', 'black', 'beige'],
      sizes: ['XS', 'S', 'M', 'L', 'XL'], price: 29.00,
      tags: ['basics', 'summer', 'casual', 'cotton'],
      styleAttributes: { fit: 'slim', neckline: 'v-neck', length: 'hip' },
      stockBySize: { XS: 8, S: 10, M: 7, L: 5, XL: 2 },
      zoneId: zones[0].id,
      imageUrls: ['https://placehold.co/400x500/f9f7f4/333?text=Tank+top'],
    },
    {
      id: 'prod-003', sku: 'TOP-BLZ-001', barcode: '3400936000063',
      name: 'Blazer oversize camel', brand: 'Mango', category: 'OUTERWEAR' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['camel', 'beige'],
      sizes: ['XS', 'S', 'M', 'L'], price: 119.95,
      tags: ['blazer', 'workwear', 'smart-casual', 'autumn'],
      styleAttributes: { fit: 'oversized', length: 'hip', lapel: 'notch' },
      stockBySize: { XS: 1, S: 3, M: 4, L: 2 },
      zoneId: zones[3].id,
      imageUrls: ['https://placehold.co/400x500/d4b896/333?text=Blazer+camel'],
    },
    {
      id: 'prod-004', sku: 'TOP-STR-001', barcode: '3400936000070',
      name: 'Chemise en soie imprimée', brand: 'Sandro', category: 'TOPS' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['navy', 'white'],
      sizes: ['XS', 'S', 'M', 'L'], price: 159.00,
      tags: ['silk', 'elegant', 'printed', 'work', 'evening'],
      styleAttributes: { fit: 'relaxed', neckline: 'collar', length: 'hip', material: 'silk' },
      stockBySize: { XS: 2, S: 2, M: 3, L: 1 },
      zoneId: zones[0].id,
      imageUrls: ['https://placehold.co/400x500/001f5b/eee?text=Chemise+soie'],
    },
    {
      id: 'prod-005', sku: 'TOP-KNT-001', barcode: '3400936000087',
      name: 'Cardigan boutonné en laine', brand: 'Arket', category: 'TOPS' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['grey', 'navy', 'camel'],
      sizes: ['XS', 'S', 'M', 'L', 'XL'], price: 99.00,
      tags: ['knitwear', 'casual', 'layering', 'autumn', 'winter'],
      styleAttributes: { fit: 'regular', neckline: 'v-neck', length: 'hip', closure: 'buttons' },
      stockBySize: { XS: 3, S: 4, M: 6, L: 4, XL: 1 },
      zoneId: zones[0].id,
      imageUrls: ['https://placehold.co/400x500/9ca3af/fff?text=Cardigan+laine'],
    },
    // BOTTOMS
    {
      id: 'prod-006', sku: 'BOT-JEA-001', barcode: '3400936000094',
      name: 'Jean slim taille haute', brand: "Levi's", category: 'BOTTOMS' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['navy', 'blue'],
      sizes: ['34', '36', '38', '40', '42'], price: 129.95,
      tags: ['denim', 'casual', 'classic', 'slim'],
      styleAttributes: { fit: 'slim', rise: 'high', wash: 'medium-blue', length: 'ankle' },
      stockBySize: { '34': 2, '36': 5, '38': 6, '40': 3, '42': 1 },
      zoneId: zones[1].id,
      imageUrls: ['https://placehold.co/400x500/2563eb/fff?text=Jean+slim'],
    },
    {
      id: 'prod-007', sku: 'BOT-SKI-001', barcode: '3400936000100',
      name: 'Jupe midi plissée', brand: 'Rouje', category: 'BOTTOMS' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['beige', 'camel'],
      sizes: ['34', '36', '38', '40'], price: 145.00,
      tags: ['midi', 'pleated', 'romantic', 'feminine', 'spring'],
      styleAttributes: { fit: 'flared', length: 'midi', silhouette: 'pleated' },
      stockBySize: { '34': 2, '36': 3, '38': 3, '40': 1 },
      zoneId: zones[0].id,
      imageUrls: ['https://placehold.co/400x500/d4b896/333?text=Jupe+midi'],
    },
    {
      id: 'prod-008', sku: 'BOT-TRS-001', barcode: '3400936000117',
      name: 'Pantalon large tailleur', brand: 'COS', category: 'BOTTOMS' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['black', 'navy', 'grey'],
      sizes: ['34', '36', '38', '40', '42'], price: 89.00,
      tags: ['tailored', 'workwear', 'minimalist', 'wide-leg', 'classic'],
      styleAttributes: { fit: 'wide-leg', rise: 'mid', length: 'full', style: 'tailored' },
      stockBySize: { '34': 2, '36': 4, '38': 5, '40': 4, '42': 2 },
      zoneId: zones[0].id,
      imageUrls: ['https://placehold.co/400x500/111111/eee?text=Pantalon+large'],
    },
    // DRESSES
    {
      id: 'prod-009', sku: 'DRS-WRP-001', barcode: '3400936000124',
      name: 'Robe portefeuille fleurie', brand: 'Rouje', category: 'DRESSES' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['white', 'beige'],
      sizes: ['34', '36', '38', '40'], price: 195.00,
      tags: ['floral', 'romantic', 'summer', 'wrap', 'feminine'],
      styleAttributes: { fit: 'wrap', length: 'midi', neckline: 'v-neck', print: 'floral' },
      stockBySize: { '34': 1, '36': 2, '38': 2, '40': 1 },
      zoneId: zones[0].id,
      imageUrls: ['https://placehold.co/400x500/f9f7f4/333?text=Robe+fleurie'],
    },
    // SHOES
    {
      id: 'prod-010', sku: 'SHO-BOT-001', barcode: '3400936000131',
      name: 'Bottines Chelsea en cuir', brand: 'Mango', category: 'SHOES' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['black', 'camel'],
      sizes: ['36', '37', '38', '39', '40', '41'], price: 89.95,
      tags: ['ankle-boot', 'chelsea', 'leather', 'casual', 'autumn'],
      styleAttributes: { type: 'chelsea-boot', heel: 'block', material: 'leather' },
      stockBySize: { '36': 2, '37': 3, '38': 4, '39': 3, '40': 2, '41': 1 },
      zoneId: zones[2].id,
      imageUrls: ['https://placehold.co/400x500/111111/eee?text=Bottines+Chelsea'],
    },
    {
      id: 'prod-011', sku: 'SHO-MUL-001', barcode: '3400936000148',
      name: 'Mules en daim', brand: 'Sézane', category: 'SHOES' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['camel', 'beige', 'navy'],
      sizes: ['36', '37', '38', '39', '40'], price: 125.00,
      tags: ['mules', 'suede', 'classic', 'minimal', 'spring', 'summer'],
      styleAttributes: { type: 'mule', heel: 'kitten', material: 'suede' },
      stockBySize: { '36': 1, '37': 2, '38': 3, '39': 2, '40': 1 },
      zoneId: zones[2].id,
      imageUrls: ['https://placehold.co/400x500/c19a6b/fff?text=Mules+daim'],
    },
    {
      id: 'prod-012', sku: 'SHO-SNK-001', barcode: '3400936000155',
      name: 'Baskets en cuir blanc', brand: 'Veja', category: 'SHOES' as ProductCategory,
      gender: 'UNISEX' as Gender, colors: ['white', 'cream'],
      sizes: ['36', '37', '38', '39', '40', '41', '42', '43'],
      price: 140.00,
      tags: ['sneaker', 'leather', 'casual', 'eco', 'minimalist'],
      styleAttributes: { type: 'sneaker', material: 'leather', style: 'low-top' },
      stockBySize: { '36': 2, '37': 3, '38': 4, '39': 5, '40': 4, '41': 3, '42': 2, '43': 1 },
      zoneId: zones[2].id,
      imageUrls: ['https://placehold.co/400x500/ffffff/333?text=Baskets+Veja'],
    },
    // BAGS
    {
      id: 'prod-013', sku: 'BAG-TOT-001', barcode: '3400936000162',
      name: 'Tote bag en toile', brand: 'Sézane', category: 'BAGS' as ProductCategory,
      gender: 'UNISEX' as Gender, colors: ['beige', 'navy'],
      sizes: ['ONE SIZE'], price: 65.00,
      tags: ['tote', 'canvas', 'casual', 'everyday', 'minimalist'],
      styleAttributes: { type: 'tote', material: 'canvas', size: 'large' },
      stockBySize: { 'ONE SIZE': 12 },
      zoneId: zones[2].id,
      imageUrls: ['https://placehold.co/400x500/d4b896/333?text=Tote+bag'],
    },
    {
      id: 'prod-014', sku: 'BAG-CLU-001', barcode: '3400936000179',
      name: 'Sac baguette en cuir', brand: 'Sandro', category: 'BAGS' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['black', 'camel'],
      sizes: ['ONE SIZE'], price: 295.00,
      tags: ['leather', 'structured', 'evening', 'work', 'classic'],
      styleAttributes: { type: 'baguette', material: 'leather', size: 'small' },
      stockBySize: { 'ONE SIZE': 3 },
      zoneId: zones[2].id,
      imageUrls: ['https://placehold.co/400x500/111111/eee?text=Sac+baguette'],
    },
    // ACCESSORIES
    {
      id: 'prod-015', sku: 'ACC-SCF-001', barcode: '3400936000186',
      name: 'Foulard en soie imprimé', brand: 'Jacquemus', category: 'ACCESSORIES' as ProductCategory,
      gender: 'UNISEX' as Gender, colors: ['cream', 'beige', 'camel'],
      sizes: ['ONE SIZE'], price: 89.00,
      tags: ['silk', 'printed', 'accessory', 'versatile', 'elegant'],
      styleAttributes: { type: 'scarf', material: 'silk', size: '90x90' },
      stockBySize: { 'ONE SIZE': 7 },
      zoneId: zones[2].id,
      imageUrls: ['https://placehold.co/400x500/fffdd0/333?text=Foulard+soie'],
    },
    {
      id: 'prod-016', sku: 'ACC-BLT-001', barcode: '3400936000193',
      name: 'Ceinture en cuir tressé', brand: 'Mango', category: 'ACCESSORIES' as ProductCategory,
      gender: 'UNISEX' as Gender, colors: ['camel', 'black'],
      sizes: ['XS/S', 'M/L', 'XL'], price: 35.95,
      tags: ['belt', 'leather', 'braided', 'casual', 'classic'],
      styleAttributes: { type: 'belt', material: 'leather', style: 'braided' },
      stockBySize: { 'XS/S': 4, 'M/L': 6, 'XL': 2 },
      zoneId: zones[2].id,
      imageUrls: ['https://placehold.co/400x500/c19a6b/fff?text=Ceinture'],
    },
    // OUTERWEAR
    {
      id: 'prod-017', sku: 'OUT-TRN-001', barcode: '3400936000209',
      name: 'Trench coat classique', brand: 'Burberry', category: 'OUTERWEAR' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['camel', 'beige'],
      sizes: ['XS', 'S', 'M', 'L', 'XL'], price: 890.00,
      tags: ['trench', 'classic', 'elegant', 'timeless', 'spring', 'autumn'],
      styleAttributes: { fit: 'regular', length: 'knee', closure: 'belt', style: 'classic' },
      stockBySize: { XS: 1, S: 1, M: 2, L: 1, XL: 1 },
      zoneId: zones[3].id,
      imageUrls: ['https://placehold.co/400x500/d4b896/333?text=Trench+Burberry'],
    },
    {
      id: 'prod-018', sku: 'OUT-PUF-001', barcode: '3400936000216',
      name: 'Puffer jacket courte', brand: 'Arket', category: 'OUTERWEAR' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['black', 'navy'],
      sizes: ['XS', 'S', 'M', 'L'], price: 199.00,
      tags: ['puffer', 'winter', 'casual', 'sporty', 'warm'],
      styleAttributes: { fit: 'cropped', length: 'waist', fill: 'down', style: 'puffer' },
      stockBySize: { XS: 2, S: 3, M: 4, L: 2 },
      zoneId: zones[3].id,
      imageUrls: ['https://placehold.co/400x500/111111/eee?text=Puffer+jacket'],
    },
    // MORE TOPS
    {
      id: 'prod-019', sku: 'TOP-LIN-001', barcode: '3400936000223',
      name: 'Chemise en lin oversize', brand: 'COS', category: 'TOPS' as ProductCategory,
      gender: 'UNISEX' as Gender, colors: ['white', 'beige', 'navy'],
      sizes: ['XS', 'S', 'M', 'L', 'XL'], price: 89.00,
      tags: ['linen', 'casual', 'summer', 'oversized', 'minimalist'],
      styleAttributes: { fit: 'oversized', neckline: 'collar', length: 'hip', material: 'linen' },
      stockBySize: { XS: 3, S: 5, M: 6, L: 4, XL: 2 },
      zoneId: zones[0].id,
      imageUrls: ['https://placehold.co/400x500/f9f7f4/333?text=Chemise+lin'],
    },
    {
      id: 'prod-020', sku: 'TOP-CRO-001', barcode: '3400936000230',
      name: 'Top crop en velours', brand: 'Zara', category: 'TOPS' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['burgundy', 'black', 'navy'],
      sizes: ['XS', 'S', 'M', 'L'], price: 49.95,
      tags: ['velvet', 'evening', 'party', 'elegant', 'winter'],
      styleAttributes: { fit: 'slim', neckline: 'square', length: 'crop', material: 'velvet' },
      stockBySize: { XS: 2, S: 4, M: 3, L: 1 },
      zoneId: zones[0].id,
      imageUrls: ['https://placehold.co/400x500/800020/eee?text=Top+velours'],
    },
    {
      id: 'prod-021', sku: 'BOT-CUL-001', barcode: '3400936000247',
      name: 'Culotte en satin', brand: 'Sandro', category: 'BOTTOMS' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['cream', 'black'],
      sizes: ['34', '36', '38', '40'], price: 119.00,
      tags: ['satin', 'elegant', 'evening', 'feminine', 'minimalist'],
      styleAttributes: { fit: 'regular', length: 'knee', style: 'culottes', material: 'satin' },
      stockBySize: { '34': 1, '36': 2, '38': 2, '40': 1 },
      zoneId: zones[0].id,
      imageUrls: ['https://placehold.co/400x500/fffdd0/333?text=Culotte+satin'],
    },
    {
      id: 'prod-022', sku: 'SHO-HEE-001', barcode: '3400936000254',
      name: 'Escarpins pointus en cuir', brand: 'Sézane', category: 'SHOES' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['black', 'camel', 'navy'],
      sizes: ['36', '37', '38', '39', '40'], price: 175.00,
      tags: ['heels', 'leather', 'elegant', 'work', 'evening', 'pointed'],
      styleAttributes: { type: 'pump', heel: 'stiletto', material: 'leather', toe: 'pointed' },
      stockBySize: { '36': 1, '37': 2, '38': 3, '39': 2, '40': 1 },
      zoneId: zones[2].id,
      imageUrls: ['https://placehold.co/400x500/111111/eee?text=Escarpins'],
    },
    {
      id: 'prod-023', sku: 'ACC-HAT-001', barcode: '3400936000261',
      name: 'Chapeau de paille', brand: 'Jacquemus', category: 'ACCESSORIES' as ProductCategory,
      gender: 'UNISEX' as Gender, colors: ['beige', 'cream'],
      sizes: ['ONE SIZE'], price: 59.00,
      tags: ['hat', 'straw', 'summer', 'beach', 'casual', 'boho'],
      styleAttributes: { type: 'hat', material: 'straw', style: 'wide-brim' },
      stockBySize: { 'ONE SIZE': 5 },
      zoneId: zones[2].id,
      imageUrls: ['https://placehold.co/400x500/d4b896/333?text=Chapeau+paille'],
    },
    {
      id: 'prod-024', sku: 'BAG-SPT-001', barcode: '3400936000278',
      name: 'Sac à dos en toile', brand: 'Arket', category: 'BAGS' as ProductCategory,
      gender: 'UNISEX' as Gender, colors: ['grey', 'black', 'navy'],
      sizes: ['ONE SIZE'], price: 79.00,
      tags: ['backpack', 'canvas', 'casual', 'daily', 'minimalist'],
      styleAttributes: { type: 'backpack', material: 'canvas', size: 'medium' },
      stockBySize: { 'ONE SIZE': 8 },
      zoneId: zones[2].id,
      imageUrls: ['https://placehold.co/400x500/9ca3af/fff?text=Sac+dos'],
    },
    {
      id: 'prod-025', sku: 'DRS-KNT-001', barcode: '3400936000285',
      name: 'Robe pull en maille', brand: 'Arket', category: 'DRESSES' as ProductCategory,
      gender: 'FEMALE' as Gender, colors: ['grey', 'camel', 'black'],
      sizes: ['XS', 'S', 'M', 'L'], price: 129.00,
      tags: ['knit', 'cozy', 'winter', 'casual', 'minimalist'],
      styleAttributes: { fit: 'regular', length: 'midi', neckline: 'round', material: 'wool-blend' },
      stockBySize: { XS: 2, S: 3, M: 4, L: 2 },
      zoneId: zones[0].id,
      imageUrls: ['https://placehold.co/400x500/9ca3af/fff?text=Robe+maille'],
    },
  ];

  for (const product of products) {
    await prisma.product.upsert({
      where: { id: product.id },
      update: {},
      create: {
        id: product.id,
        storeId: store.id,
        zoneId: product.zoneId,
        sku: product.sku,
        barcode: product.barcode,
        name: product.name,
        brand: product.brand,
        category: product.category,
        gender: product.gender,
        colors: product.colors,
        sizes: product.sizes,
        price: product.price,
        tags: product.tags,
        styleAttributes: product.styleAttributes,
        stockBySize: product.stockBySize,
        imageUrls: product.imageUrls,
        isActive: true,
      },
    });
  }

  console.log(`✓ Products: ${products.length} items seeded`);

  // ─── Surveys ─────────────────────────────────────────────────────────────────
  await prisma.survey.upsert({
    where: { id: 'survey-001' },
    update: {},
    create: {
      id: 'survey-001',
      storeId: store.id,
      trigger: 'AFTER_SCAN_NO_PURCHASE',
      question: "Qu'est-ce qui vous a fait hésiter ?",
      options: [
        { id: 'price', label: 'Prix trop élevé', emoji: '💸' },
        { id: 'size', label: 'Pas ma taille', emoji: '📏' },
        { id: 'style', label: 'Style ne me convient pas', emoji: '🎨' },
        { id: 'found_better', label: "J'ai trouvé mieux ailleurs", emoji: '👀' },
      ],
      isActive: true,
    },
  });

  await prisma.survey.upsert({
    where: { id: 'survey-002' },
    update: {},
    create: {
      id: 'survey-002',
      storeId: store.id,
      trigger: 'AFTER_OUTFIT_VIEW',
      question: 'Comment évaluez-vous cette suggestion de tenue ?',
      options: [
        { id: 'love', label: "J'adore, je vais acheter !", emoji: '❤️' },
        { id: 'like', label: 'Bonne idée mais pas aujourd\'hui', emoji: '👍' },
        { id: 'meh', label: 'Pas vraiment mon style', emoji: '😐' },
        { id: 'price_barrier', label: 'Trop cher au total', emoji: '💸' },
      ],
      isActive: true,
    },
  });

  console.log('✓ Surveys: 2 seeded');

  // ─── Staff ────────────────────────────────────────────────────────────────────
  const staffPassword = await bcrypt.hash('admin1234', 12);
  await prisma.staffMember.upsert({
    where: { storeId_email: { storeId: store.id, email: 'manager@stylestore.fr' } },
    update: {},
    create: {
      storeId: store.id,
      email: 'manager@stylestore.fr',
      hashedPassword: staffPassword,
      role: 'MANAGER',
      firstName: 'Sophie',
      lastName: 'Martin',
    },
  });

  console.log('✓ Staff: manager@stylestore.fr (password: admin1234)');

  // ─── Demo customers ───────────────────────────────────────────────────────────
  const customerPassword = await bcrypt.hash('demo1234', 12);

  const customer1 = await prisma.customer.upsert({
    where: { storeId_email: { storeId: store.id, email: 'marie@demo.fr' } },
    update: {},
    create: {
      id: 'cust-001',
      storeId: store.id,
      email: 'marie@demo.fr',
      hashedPassword: customerPassword,
      firstName: 'Marie',
      lastName: 'Dupont',
      gender: 'FEMALE',
    },
  });

  // Simulate interactions for Marie
  await prisma.styleProfile.upsert({
    where: { customerId: customer1.id },
    update: {},
    create: {
      customerId: customer1.id,
      dominantColors: [
        { color: 'navy', weight: 0.85 },
        { color: 'camel', weight: 0.70 },
        { color: 'cream', weight: 0.60 },
        { color: 'black', weight: 0.45 },
      ],
      stylePersonas: ['casual-chic', 'minimalist'],
      priceRangeLow: 50,
      priceRangeHigh: 150,
      brandAffinities: [
        { brand: 'Sandro', score: 0.9 },
        { brand: 'Arket', score: 0.75 },
        { brand: 'COS', score: 0.65 },
      ],
      categoryWeights: { TOPS: 0.8, BOTTOMS: 0.75, SHOES: 0.6, BAGS: 0.3 },
      confidenceScore: 0.72,
      totalInteractions: 36,
    },
  });

  console.log(`✓ Demo customers: marie@demo.fr (password: demo1234)`);
  console.log('\n✅ Seed completed successfully!\n');
  console.log('Store API Key:', store.apiKey);
  console.log('Store ID:', store.id);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
