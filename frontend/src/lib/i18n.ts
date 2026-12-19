import type { Language } from '@/types';

const translations = {
  en: {
    brand: 'VendorConnect',
    tagline: 'Fresh from your neighborhood vendors',
    navMarketplace: 'Marketplace',
    navNearby: 'Nearby Vendors',
    navCompare: 'Compare Prices',
    navOffers: 'Daily Offers',
    navDashboard: 'Dashboard',
    navLogin: 'Sign In',
    navRegister: 'Join Now',
    navLogout: 'Sign Out',
    searchPlaceholder: 'Search vegetables, fruits, dairy, or shops...',
    useMyLocation: 'Use My Location',
    voiceAssistant: 'Kannada Voice Assistant',
    available: 'Available',
    limitedStock: 'Limited Stock',
    outOfStock: 'Out of Stock',
    sendEnquiry: 'Send Enquiry',
    viewShop: 'View Shop',
    compare: 'Compare',
    activeOffers: 'Active Offers',
    noResults: 'No matching items found',
  },
  kn: {
    brand: 'ವೆಂಡರ್‌ಕನೆಕ್ಟ್',
    tagline: 'ನಿಮ್ಮ ಹತ್ತಿರದ ಅಂಗಡಿಗಳಿಂದ ತಾಜಾ ಉತ್ಪನ್ನಗಳು',
    navMarketplace: 'ಮಾರುಕಟ್ಟೆ',
    navNearby: 'ಹತ್ತಿರದ ಅಂಗಡಿಗಳು',
    navCompare: 'ಬೆಲೆ ಹೋಲಿಕೆ',
    navOffers: 'ಇಂದಿನ ಆಫರ್‌ಗಳು',
    navDashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    navLogin: 'ಲಾಗಿನ್',
    navRegister: 'ನೋಂದಣಿ',
    navLogout: 'ಲಾಗ್ ಔಟ್',
    searchPlaceholder: 'ತರಕಾರಿ, ಹಣ್ಣು, ಹಾಲು ಅಥವಾ ಅಂಗಡಿ ಹುಡುಕಿ...',
    useMyLocation: 'ನನ್ನ ಸ್ಥಳ ಬಳಸಿ',
    voiceAssistant: 'ಕನ್ನಡ ಧ್ವನಿ ಸಹಾಯಕ',
    available: 'ಲಭ್ಯವಿದೆ',
    limitedStock: 'ಸೀಮಿತ ಸ್ಟಾಕ್',
    outOfStock: 'ಲಭ್ಯವಿಲ್ಲ',
    sendEnquiry: 'ವಿಚಾರಣೆ ಕಳುಹಿಸಿ',
    viewShop: 'ಅಂಗಡಿ ನೋಡಿ',
    compare: 'ಹೋಲಿಸಿ',
    activeOffers: 'ಸಕ್ರಿಯ ಆಫರ್‌ಗಳು',
    noResults: 'ಯಾವುದೇ ಫಲಿತಾಂಶಗಳು ಕಂಡುಬಂದಿಲ್ಲ',
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

export function t(lang: Language, key: TranslationKey): string {
  return translations[lang]?.[key] ?? translations.en[key];
}
