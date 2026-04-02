export const SUPPORTED_LANGUAGES = [
  { name: "French", code: "fr", flag: "FR", native: "Francais" },
  { name: "English", code: "en", flag: "GB", native: "English" },
  { name: "Italian", code: "it", flag: "IT", native: "Italiano" },
  { name: "Spanish", code: "es", flag: "ES", native: "Espanol" },
  { name: "German", code: "de", flag: "DE", native: "Deutsch" },
  { name: "Portuguese", code: "pt", flag: "PT", native: "Portugues" },
  { name: "Russian", code: "ru", flag: "RU", native: "Russkij" },
  { name: "Japanese", code: "ja", flag: "JP", native: "Nihongo" },
  { name: "Korean", code: "ko", flag: "KR", native: "Hangugeo" },
  { name: "Arabic", code: "ar", flag: "SA", native: "Al-Arabiyyah" },
  { name: "Chinese", code: "zh", flag: "CN", native: "Zhongwen" },
];

export const VOICE_PRESETS = [
  { name: "aiden", gender: "male", origin: "English", description: "Sunny American male, clear midrange" },
  { name: "ryan", gender: "male", origin: "English", description: "Dynamic male, strong rhythmic drive" },
  { name: "dylan", gender: "male", origin: "Chinese", description: "Youthful male, clear and natural" },
  { name: "eric", gender: "male", origin: "Chinese", description: "Lively male, slightly husky" },
  { name: "uncle_fu", gender: "male", origin: "Chinese", description: "Seasoned male, low mellow timbre" },
  { name: "serena", gender: "female", origin: "Chinese", description: "Warm, gentle young female" },
  { name: "vivian", gender: "female", origin: "Chinese", description: "Bright, slightly edgy young female" },
  { name: "ono_anna", gender: "female", origin: "Japanese", description: "Playful female, light and nimble" },
  { name: "sohee", gender: "female", origin: "Korean", description: "Warm female, rich emotion" },
];

export const PLANS = {
  free:    { name: "Free",    price: 0,    credits: 5_000,   cloning: false, api: false },
  starter: { name: "Starter", price: 2.50, credits: 30_000,  cloning: true,  api: false },
  creator: { name: "Creator", price: 5.50, credits: 100_000, cloning: true,  api: false },
  pro:     { name: "Pro",     price: 49,   credits: 500_000, cloning: true,  api: true },
};

export const CREDIT_PACKS = [
  { id: "pack_10k",  credits: 10_000,    price: 1 },
  { id: "pack_50k",  credits: 50_000,    price: 4 },
  { id: "pack_200k", credits: 200_000,   price: 14 },
  { id: "pack_1m",   credits: 1_000_000, price: 60 },
];
