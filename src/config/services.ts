export type VendorServiceKey =
  | "halwae"
  | "makeup"
  | "mehedi"
  | "pandit"
  | "camera"
  | "car"
  | "water"
  | "dj"
  | "decoration"
  | "marriage"
  | "rath"
  | "jaimala"
  | "fastfood"
  | "sweet"
  | "card";

export interface VendorServiceMeta {
  key: VendorServiceKey;
  roleId: number;
  label: string;
  short: string;
  category: string;
  blurb: string;
  emoji: string;
  icon:
    | "restaurant"
    | "sparkles"
    | "color-palette"
    | "flame"
    | "camera"
    | "car"
    | "water"
    | "musical-notes"
    | "flower"
    | "business"
    | "ribbon"
    | "fast-food"
    | "gift"
    | "mail";
  live: boolean;
}

/** Mirrors web-vender/src/lib/services.ts & auth-service userType.js */
export const VENDOR_SERVICES: readonly VendorServiceMeta[] = [
  { key: "halwae", roleId: 9, label: "Halwae / Catering", short: "Catering", category: "Catering", blurb: "Master catering chefs, royal buffets, and live food counters.", emoji: "🍲", icon: "restaurant", live: true },
  { key: "makeup", roleId: 13, label: "Bridal Makeup", short: "Makeup", category: "Grooming", blurb: "HD bridal makeup, hair styling, and pre-bridal packages.", emoji: "💄", icon: "sparkles", live: true },
  { key: "mehedi", roleId: 14, label: "Mehedi Artist", short: "Mehedi", category: "Grooming", blurb: "Bridal Rajasthani and Arabic mehedi and family packages.", emoji: "🌿", icon: "color-palette", live: true },
  { key: "pandit", roleId: 18, label: "Pandit Ji / Pooja", short: "Pandit", category: "Rituals", blurb: "Vedic wedding ceremonies, havan, griha pravesh & consultations.", emoji: "🙏", icon: "flame", live: true },
  { key: "camera", roleId: 15, label: "Photography & Reel", short: "Camera", category: "Media", blurb: "Candid wedding photography, drone coverage & cinematic films.", emoji: "📷", icon: "camera", live: true },
  { key: "car", roleId: 17, label: "Baraat Luxury Cars", short: "Cars", category: "Transport", blurb: "Audi, BMW & Thar bridal decoration and chauffeur rentals.", emoji: "🚗", icon: "car", live: true },
  { key: "water", roleId: 10, label: "Water Supply", short: "Water", category: "Utility", blurb: "Drinking water tankers and chilled water can supply.", emoji: "💧", icon: "water", live: true },
  { key: "dj", roleId: 4, label: "DJ & Sound", short: "DJ", category: "Entertainment", blurb: "DJ sound systems, lighting setup, and dance floor production.", emoji: "🎵", icon: "musical-notes", live: false },
  { key: "marriage", roleId: 5, label: "Marriage Hall", short: "Venue", category: "Venue", blurb: "Banquet halls, resorts, and wedding lawn bookings.", emoji: "🏛️", icon: "business", live: true },
  { key: "rath", roleId: 6, label: "Rath & Baggi", short: "Rath", category: "Transport", blurb: "Vintage rath, decorated ghodi, baggi & royal baraat entries.", emoji: "🐎", icon: "ribbon", live: false },
  { key: "decoration", roleId: 7, label: "Stage Decoration", short: "Decor", category: "Decor", blurb: "Mandap, floral entrance gates, stage, and theme decor.", emoji: "🌸", icon: "flower", live: false },
  { key: "jaimala", roleId: 8, label: "Jaimala Theme", short: "Jaimala", category: "Decor", blurb: "Revolving jaimala stages, hydraulic entry, and cold pyro.", emoji: "💐", icon: "sparkles", live: false },
  { key: "fastfood", roleId: 11, label: "Fast Food Counters", short: "Fastfood", category: "Catering", blurb: "Chaat stalls, mocktail bars, pizza, and bakery counters.", emoji: "🍔", icon: "fast-food", live: false },
  { key: "sweet", roleId: 12, label: "Mithai / Sweets", short: "Sweets", category: "Catering", blurb: "Specialty mawa sweets, gift boxes, and dry fruit hampers.", emoji: "🍬", icon: "gift", live: false },
  { key: "card", roleId: 16, label: "Wedding Cards", short: "Cards", category: "Media", blurb: "Luxury invitation card design, digital invites & printing.", emoji: "💌", icon: "mail", live: false },
];

export const LIVE_SERVICES = VENDOR_SERVICES.filter((s) => s.live);

export function getServiceByKey(key: VendorServiceKey): VendorServiceMeta {
  return VENDOR_SERVICES.find((s) => s.key === key) ?? VENDOR_SERVICES[0];
}

export function getServiceByRole(roleId?: number): VendorServiceMeta {
  return VENDOR_SERVICES.find((s) => s.roleId === roleId) ?? VENDOR_SERVICES[0];
}
