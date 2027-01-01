import { CustomTirePhoto, TirePhotoMeta } from '../types';

export interface TireCatalogPhoto {
  id: string;
  src: string;
  artSrc?: string;
  label: string;
  brand: string;
  size: string;
  isCustom?: boolean;
}

export const SHOP_BANNER_POSTER =
  '/assets/aistudio/file_000000007c9c8211871443dea6c96e1d_83cb37ce.png';

export const TIRE_PHOTO_GALLERY: TireCatalogPhoto[] = [
  {
    id: 'sicuro_385_55',
    src: '/assets/aistudio/IMG-20261209-WA0043_31ca1854.jpg',
    artSrc: '/src/assets/images/art_tire_sicuro_385_1798643811849.jpg',
    label: 'آج ۴ شیار موج‌دار (تریلی)',
    brand: 'Sicuro',
    size: '385/55R22.5',
  },
  {
    id: 'rockpillar_ra78',
    src: '/assets/aistudio/IMG-20261209-WA0059_ffe17dcf.jpg',
    artSrc: '/src/assets/images/art_tire_rockpillar_ra78_1798643812997.jpg',
    label: 'Rockpillar RA78 آج شش‌ضلعی جاده‌ای',
    brand: 'Rockpillar',
    size: '315/80R22.5',
  },
  {
    id: 'zigzag_wa0082',
    src: '/assets/aistudio/IMG-20261219-WA0082_8a430974.jpg',
    artSrc: '/src/assets/images/art_tire_zigzag_steer_1798643809132.jpg',
    label: 'آج زیگزاگ فرمان ۵ شیار',
    brand: 'Arivo',
    size: '315/80R22.5',
  },
  {
    id: 'hex_lug_wa0085',
    src: '/assets/aistudio/IMG-20261219-WA0085_80f1a2b4.jpg',
    artSrc: '/src/assets/images/art_tire_hex_mining_1798643810033.jpg',
    label: 'آج شش‌ضلعی معدنی سنگین',
    brand: 'X-Ran',
    size: '12.00R24',
  },
  {
    id: 'block_drive_wa0081',
    src: '/assets/aistudio/IMG-20261219-WA0081_1298a2ff.jpg',
    artSrc: '/src/assets/images/art_tire_block_drive_1798643810461.jpg',
    label: 'آج بلوکی دیفرانسیل سنگین',
    brand: 'Arivo',
    size: '315/80R22.5',
  },
  {
    id: 'ht108_385_65',
    src: '/assets/aistudio/IMG-20261209-WA0054_663cd382.jpg',
    artSrc: '/src/assets/images/art_tire_ht108_trailer_1798643813075.jpg',
    label: 'HT108 تریلی ۴ شیار صاف',
    brand: 'Sicuro',
    size: '385/65R22.5',
  },
  {
    id: 'sicuro_drive_clear',
    src: '/assets/aistudio/IMG-20261213-WA0056_d63b1c1c.jpg',
    label: 'آج بلوکی دیفرانسیل',
    brand: 'Sicuro',
    size: '315/80R22.5',
  },
  {
    id: 'sicuro_pair',
    src: '/assets/aistudio/IMG-20261209-WA0049_c4f761d8.jpg',
    label: 'آج V شکل جفتی',
    brand: 'Sicuro',
    size: '315/80R22.5',
  },
  {
    id: 'sicuro_v_wa0066',
    src: '/assets/aistudio/IMG-20261209-WA0066_495c4005.jpg',
    label: 'آج L/V دیفرانسیل جفتی',
    brand: 'Sicuro',
    size: '315/80R22.5',
  },
  {
    id: 'rockpillar_ra76',
    src: '/assets/aistudio/IMG-20261209-WA0058_a56ce7f7.jpg',
    label: 'Rockpillar RA76',
    brand: 'Rockpillar',
    size: '315/80R22.5',
  },
  {
    id: 'rockpillar_ra66_poster',
    src: '/assets/aistudio/IMG-20261209-WA0057_e6c8e94c.jpg',
    label: 'Rockpillar RA66 تریلی',
    brand: 'Rockpillar',
    size: '385/65R22.5',
  },
  {
    id: 'ht357_steer',
    src: '/assets/aistudio/IMG-20261209-WA0050_84afab05.jpg',
    label: 'HT357 فرمان جاده‌ای',
    brand: 'Arivo',
    size: '315/80R22.5',
  },
  {
    id: 'ht326_rib',
    src: '/assets/aistudio/IMG-20261209-WA0052_dc091c5b.jpg',
    label: 'HT326 جاده‌ای',
    brand: 'X-Ran',
    size: '315/80R22.5',
  },
  {
    id: 'ht332_stack',
    src: '/assets/aistudio/IMG-20261209-WA0048_632e83d5.jpg',
    label: 'HT332 تریلی',
    brand: 'Sicuro',
    size: '385/65R22.5',
  },
  {
    id: 'stack_wa0051',
    src: '/assets/aistudio/IMG-20261209-WA0051_11e8cad0.jpg',
    label: 'آج بلوکی ۳ خط سفید',
    brand: 'Rockpillar',
    size: '315/80R22.5',
  },
  {
    id: 'stack_wa0047',
    src: '/assets/aistudio/IMG-20261209-WA0047_5507913f.jpg',
    label: 'مجموعه لاستیک فرمان و دیفرانسیل',
    brand: 'Sicuro',
    size: '315/80R22.5',
  },
  {
    id: 'stack_wa0044',
    src: '/assets/aistudio/IMG-20261209-WA0044_9cb18f32.jpg',
    label: 'مجموعه لاستیک‌های جاده‌ای',
    brand: 'Arivo',
    size: '315/80R22.5',
  },
  {
    id: 'zigzag_385_65',
    src: '/assets/aistudio/IMG-20261209-WA0056_695a15a4.jpg',
    label: 'آج زیگزاگ تریلی',
    brand: 'Rockpillar',
    size: '385/65R22.5',
  },
  {
    id: 'zigzag_315_80',
    src: '/assets/aistudio/IMG-20261209-WA0042_961f0cf0.jpg',
    label: 'آج زیگزاگ 315/80R22.5',
    brand: 'Arivo',
    size: '315/80R22.5',
  },
  {
    id: 'mining_lug_wa0080',
    src: '/assets/aistudio/IMG-20261219-WA0080_b0fb6e14.jpg',
    label: 'آج کوهستانی / معدنی',
    brand: 'Rockpillar',
    size: '12.00R24',
  },
  {
    id: 'drive_lines_wa0065',
    src: '/assets/aistudio/IMG-20261209-WA0065_5614beed.jpg',
    label: 'Rockpillar RA78 آج ۳ خط',
    brand: 'Rockpillar',
    size: '315/80R22.5',
  },
  {
    id: 'deep_hex_wa0074',
    src: '/assets/aistudio/IMG-20261209-WA0074_05ba4723.jpg',
    label: 'آج شش‌ضلعی درشت',
    brand: 'X-Ran',
    size: '12.00R24',
  },
  {
    id: 'deep_lug_wa0060',
    src: '/assets/aistudio/IMG-20261209-WA0060_cb836f4b.jpg',
    label: 'آج سنگین دیفرانسیل',
    brand: 'Sicuro',
    size: '315/80R22.5',
  },
  {
    id: 'highway_4groove_wa0055',
    src: '/assets/aistudio/IMG-20261209-WA0055_9f4d8ddd.jpg',
    label: 'آج ۴ شیار فرمان بزرگراه',
    brand: 'Arivo',
    size: '295/80R22.5',
  },
  {
    id: 'offroad_stack_wa0094',
    src: '/assets/aistudio/IMG-20261209-WA0094_f1d268ab.jpeg',
    label: 'آج سنگین کارگاهی',
    brand: 'X-Ran',
    size: '12.00R24',
  },
  {
    id: 'shelf_display_wa0053',
    src: '/assets/aistudio/IMG-20261209-WA0053_aa004153.jpg',
    label: 'نمای قفسه لاستیک‌ها',
    brand: 'Sicuro',
    size: '315/80R22.5',
  },
  {
    id: 'textured_lug_wa0045',
    src: '/assets/aistudio/IMG-20261209-WA0045_e711a15c.jpg',
    label: 'آج بافت‌دار سنگین',
    brand: 'Rockpillar',
    size: '315/80R22.5',
  },
];

export const ARTISTIC_TIRE_PHOTOS = TIRE_PHOTO_GALLERY.filter((p) => Boolean(p.artSrc));

export function getAllVisiblePhotos(
  customPhotos?: CustomTirePhoto[],
  hiddenPhotoIds?: string[]
): TireCatalogPhoto[] {
  const hidden = new Set(hiddenPhotoIds || []);
  const custom: TireCatalogPhoto[] = (customPhotos || []).map((p) => ({
    id: p.id,
    src: p.src,
    label: p.label,
    brand: p.brand,
    size: p.size,
    isCustom: true,
  }));
  const builtIn = TIRE_PHOTO_GALLERY.filter((p) => !hidden.has(p.id));
  return [...custom, ...builtIn];
}

export function getDisplayPhotoSrc(photo: TireCatalogPhoto, preferArt = true): string {
  return preferArt && photo.artSrc ? photo.artSrc : photo.src;
}

export function getResolvedPhotoMeta(
  photo: TireCatalogPhoto,
  photoMeta?: Record<string, TirePhotoMeta>
): { brand: string; size: string; label: string; confirmed: boolean } {
  const override = photoMeta?.[photo.id];
  return {
    brand: override?.brand?.trim() || photo.brand,
    size: override?.size?.trim() || photo.size,
    label: override?.label?.trim() || photo.label,
    confirmed: Boolean(override?.confirmed),
  };
}

export function findCatalogPhotoBySrc(
  src?: string,
  customPhotos?: CustomTirePhoto[],
  hiddenPhotoIds?: string[]
): TireCatalogPhoto | undefined {
  if (!src) return undefined;
  return getAllVisiblePhotos(customPhotos, hiddenPhotoIds).find(
    (p) => p.src === src || p.artSrc === src
  );
}

export function findTirePhoto(
  brand: string,
  size: string,
  photoMeta?: Record<string, TirePhotoMeta>,
  customPhotos?: CustomTirePhoto[],
  hiddenPhotoIds?: string[]
): string | undefined {
  const b = brand.trim().toLowerCase();
  const s = size.trim().toLowerCase();

  const resolved = getAllVisiblePhotos(customPhotos, hiddenPhotoIds).map((photo) => ({
    photo,
    meta: getResolvedPhotoMeta(photo, photoMeta),
  }));

  // 1. Exact brand + size confirmed by user
  const userExact = resolved.find(
    (x) =>
      x.meta.confirmed &&
      x.meta.brand.toLowerCase() === b &&
      x.meta.size.toLowerCase() === s
  );
  if (userExact) return getDisplayPhotoSrc(userExact.photo, true);

  // 2. Confirmed brand by user (prefer artistic studio version if present)
  const userBrandArt = resolved.find(
    (x) => x.meta.confirmed && x.meta.brand.toLowerCase() === b && Boolean(x.photo.artSrc)
  );
  if (userBrandArt) return getDisplayPhotoSrc(userBrandArt.photo, true);

  const userBrand = resolved.find(
    (x) => x.meta.confirmed && x.meta.brand.toLowerCase() === b
  );
  if (userBrand) return getDisplayPhotoSrc(userBrand.photo, true);

  // 3. Default exact match (prefer artistic)
  const exactArt = resolved.find(
    (x) =>
      x.meta.brand.toLowerCase() === b &&
      x.meta.size.toLowerCase() === s &&
      Boolean(x.photo.artSrc)
  );
  if (exactArt) return getDisplayPhotoSrc(exactArt.photo, true);

  const exact = resolved.find(
    (x) => x.meta.brand.toLowerCase() === b && x.meta.size.toLowerCase() === s
  );
  if (exact) return getDisplayPhotoSrc(exact.photo, true);

  // 4. Brand match (prefer artistic)
  const byBrandArt = resolved.find(
    (x) => x.meta.brand.toLowerCase() === b && Boolean(x.photo.artSrc)
  );
  if (byBrandArt) return getDisplayPhotoSrc(byBrandArt.photo, true);

  const byBrand = resolved.find((x) => x.meta.brand.toLowerCase() === b);
  if (byBrand) return getDisplayPhotoSrc(byBrand.photo, true);

  // 5. Size match
  const bySize = resolved.find((x) => x.meta.size.toLowerCase() === s);
  return bySize ? getDisplayPhotoSrc(bySize.photo, true) : undefined;
}
