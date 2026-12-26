import { Platform } from "react-native";

const defaultHost = Platform.OS === "android" ? "10.0.2.2" : "127.0.0.1";

export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export const firebaseConfig: FirebaseWebConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "",
};

export const VENDOR_ROLE = Number(process.env.EXPO_PUBLIC_VENDOR_ROLE || 2);

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.appId && firebaseConfig.projectId);
}

export interface ApiEndpoints {
  authUrl: string;
  adminUrl: string;
  cateringUrl: string;
  marriageUrl: string;
  makeupUrl: string;
  mehediUrl: string;
  panditUrl: string;
  cameraUrl: string;
  vichelUrl: string;
  waterUrl: string;
  cateringCategoryType: number;
  makeupCategoryType: number;
  marriageVenueTypeCategoryType: number;
  marriageEventTypeCategoryType: number;
}

const DEFAULT_ENDPOINTS: ApiEndpoints = {
  authUrl: process.env.EXPO_PUBLIC_AUTH_API_URL || `http://${defaultHost}:3000`,
  adminUrl: process.env.EXPO_PUBLIC_ADMIN_API_URL || `http://${defaultHost}:3014`,
  cateringUrl: process.env.EXPO_PUBLIC_CATERING_API_URL || `http://${defaultHost}:3041/api/v1`,
  marriageUrl: process.env.EXPO_PUBLIC_MARRIAGE_API_URL || `http://${defaultHost}:3090/api/v1`,
  makeupUrl: process.env.EXPO_PUBLIC_MAKEUP_API_URL || `http://${defaultHost}:3031/api/v1`,
  mehediUrl: process.env.EXPO_PUBLIC_MEHEDI_API_URL || `http://${defaultHost}:3009/api/v1`,
  panditUrl: process.env.EXPO_PUBLIC_PANDIT_API_URL || `http://${defaultHost}:3016/api/v1`,
  cameraUrl: process.env.EXPO_PUBLIC_CAMERA_API_URL || `http://${defaultHost}:3001/api/v1`,
  vichelUrl: process.env.EXPO_PUBLIC_VICHEL_API_URL || `http://${defaultHost}:3012/api/v1`,
  waterUrl: process.env.EXPO_PUBLIC_WATER_API_URL || `http://${defaultHost}:3013/api/water/v1`,
  cateringCategoryType: Number(process.env.EXPO_PUBLIC_CATERING_CATEGORY_TYPE || 6),
  makeupCategoryType: Number(process.env.EXPO_PUBLIC_MAKEUP_CATEGORY_TYPE || 8),
  marriageVenueTypeCategoryType: Number(process.env.EXPO_PUBLIC_MARRIAGE_VENUE_TYPE_CATEGORY_TYPE || 12),
  marriageEventTypeCategoryType: Number(process.env.EXPO_PUBLIC_MARRIAGE_EVENT_TYPE_CATEGORY_TYPE || 12),
};

let runtimeHostOverride: string | null = null;

export function setRuntimeServerHost(host: string | null) {
  const clean = (host ?? "").trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/:\d+$/, "");
  runtimeHostOverride = clean || null;
}

export function getRuntimeServerHost(): string | null {
  return runtimeHostOverride;
}

function replaceHost(url: string): string {
  if (!runtimeHostOverride) return url;
  return url.replace(/^(https?:\/\/)([^:/]+)/, `$1${runtimeHostOverride}`);
}

export function getApiEndpoints(): ApiEndpoints {
  return {
    authUrl: replaceHost(DEFAULT_ENDPOINTS.authUrl),
    adminUrl: replaceHost(DEFAULT_ENDPOINTS.adminUrl),
    cateringUrl: replaceHost(DEFAULT_ENDPOINTS.cateringUrl),
    marriageUrl: replaceHost(DEFAULT_ENDPOINTS.marriageUrl),
    makeupUrl: replaceHost(DEFAULT_ENDPOINTS.makeupUrl),
    mehediUrl: replaceHost(DEFAULT_ENDPOINTS.mehediUrl),
    panditUrl: replaceHost(DEFAULT_ENDPOINTS.panditUrl),
    cameraUrl: replaceHost(DEFAULT_ENDPOINTS.cameraUrl),
    vichelUrl: replaceHost(DEFAULT_ENDPOINTS.vichelUrl),
    waterUrl: replaceHost(DEFAULT_ENDPOINTS.waterUrl),
    cateringCategoryType: DEFAULT_ENDPOINTS.cateringCategoryType,
    makeupCategoryType: DEFAULT_ENDPOINTS.makeupCategoryType,
    marriageVenueTypeCategoryType: DEFAULT_ENDPOINTS.marriageVenueTypeCategoryType,
    marriageEventTypeCategoryType: DEFAULT_ENDPOINTS.marriageEventTypeCategoryType,
  };
}
