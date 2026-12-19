import type { AvailabilityStatus, ProductUnit } from '@/types';

export interface ParsedVoiceCommand {
  rawTranscript: string;
  language: 'kn-IN' | 'en-IN';
  productName: string | null;
  productNameKn: string | null;
  quantity: number | null;
  unit: ProductUnit | null;
  price: number | null;
  availability: AvailabilityStatus | null;
  confidenceNotes: string[];
}

interface ProductDictionaryEntry {
  english: string;
  kannada: string;
  aliases: string[];
}

const PRODUCT_DICTIONARY: ProductDictionaryEntry[] = [
  { english: 'Tomato', kannada: 'ಟೊಮೇಟೊ', aliases: ['tomato', 'tomatoes', 'ಟೊಮೇಟೊ', 'ಟೊಮೆಟೊ', 'ಟಮಾಟೋ', 'tometo'] },
  { english: 'Onion', kannada: 'ಈರುಳ್ಳಿ', aliases: ['onion', 'onions', 'ಈರುಳ್ಳಿ', 'ಇರುಳ್ಳಿ', 'eerulli'] },
  { english: 'Potato', kannada: 'ಆಲೂಗಡ್ಡೆ', aliases: ['potato', 'potatoes', 'ಆಲೂಗಡ್ಡೆ', 'ಆಲೂಗೆಡ್ಡೆ', 'alugadde'] },
  { english: 'Carrot', kannada: 'ಕ್ಯಾರೆಟ್', aliases: ['carrot', 'carrots', 'ಕ್ಯಾರೆಟ್', 'kyaret'] },
  { english: 'Green Chilli', kannada: 'ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ', aliases: ['green chilli', 'chilli', 'chillies', 'ಹಸಿರು ಮೆಣಸಿನಕಾಯಿ', 'ಮೆಣಸಿನಕಾಯಿ'] },
  { english: 'Coriander Leaves', kannada: 'ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು', aliases: ['coriander', 'coriander leaves', 'ಕೊತ್ತಂಬರಿ', 'ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು'] },
  { english: 'Fresh Milk', kannada: 'ತಾಜಾ ಹಾಲು', aliases: ['milk', 'fresh milk', 'ಹಾಲು', 'ತಾಜಾ ಹಾಲು'] },
  { english: 'Farm Curd', kannada: 'ಮೊಸರು', aliases: ['curd', 'yogurt', 'ಮೊಸರು'] },
  { english: 'Fresh Paneer', kannada: 'ಪನೀರ್', aliases: ['paneer', 'ಪನೀರ್'] },
  { english: 'Banana', kannada: 'ಬಾಳೆಹಣ್ಣು', aliases: ['banana', 'bananas', 'ಬಾಳೆಹಣ್ಣು', 'ಬಾಳೆ'] },
  { english: 'Apple', kannada: 'ಸೇಬು', aliases: ['apple', 'apples', 'ಸೇಬು'] },
  { english: 'Sona Masoori Rice', kannada: 'ಸೋನಾ ಮಸೂರಿ ಅಕ್ಕಿ', aliases: ['rice', 'sona masoori', 'ಅಕ್ಕಿ', 'ಸೋನಾ ಮಸೂರಿ ಅಕ್ಕಿ'] },
  { english: 'Ragi Flour', kannada: 'ರಾಗಿ ಹಿಟ್ಟು', aliases: ['ragi flour', 'ragi', 'ರಾಗಿ', 'ರಾಗಿ ಹಿಟ್ಟು'] },
  { english: 'Whole Wheat Bread', kannada: 'ಗೋಧಿ ಬ್ರೆಡ್', aliases: ['bread', 'wheat bread', 'ಬ್ರೆಡ್', 'ಗೋಧಿ ಬ್ರೆಡ್'] },
  { english: 'Turmeric Powder', kannada: 'ಅರಿಶಿನ ಪುಡಿ', aliases: ['turmeric', 'ಅರಿಶಿನ', 'ಅರಿಶಿನ ಪುಡಿ'] },
];

const KANNADA_DIGIT_MAP: Record<string, string> = {
  '೦': '0',
  '೧': '1',
  '೨': '2',
  '೩': '3',
  '೪': '4',
  '೫': '5',
  '೬': '6',
  '೭': '7',
  '೮': '8',
  '೯': '9',
};

function normalizeDigits(text: string): string {
  return text.replace(/[೦-೯]/g, (ch) => KANNADA_DIGIT_MAP[ch] ?? ch);
}

const UNIT_PATTERNS: Array<{ unit: ProductUnit; regex: RegExp }> = [
  { unit: 'kg', regex: /\b(kg|kgs|kilo|kilos|kilogram|kilograms)\b|ಕೆಜಿ|ಕಿಲೋ|ಕಿಲೋಗ್ರಾಂ/i },
  { unit: 'g', regex: /\b(g|gm|gms|gram|grams)\b|ಗ್ರಾಂ/i },
  { unit: 'liter', regex: /\b(l|ltr|liter|liters|litre|litres)\b|ಲೀಟರ್/i },
  { unit: 'ml', regex: /\b(ml|milliliter|millilitre)\b|ಮಿಲಿ/i },
  { unit: 'dozen', regex: /\b(dozen|doz)\b|ಡಜನ್/i },
  { unit: 'bunch', regex: /\b(bunch|bunches)\b|ಕಟ್ಟು|ಕಟ್ಟುಗಳು/i },
  { unit: 'pack', regex: /\b(pack|packs|packet|packets)\b|ಪ್ಯಾಕ್|ಪ್ಯಾಕೆಟ್/i },
  { unit: 'piece', regex: /\b(piece|pieces|pcs|pc)\b|ಪೀಸ್|ತುಂಡು/i },
];

/**
 * Pure voice-command parser kept decoupled from speech recognition & database updates.
 * Converts Kannada (`kn-IN`) or English (`en-IN`) transcripts into structured draft updates.
 */
export function parseVoiceCommand(
  rawTranscript: string,
  language: 'kn-IN' | 'en-IN'
): ParsedVoiceCommand {
  const cleaned = normalizeDigits(rawTranscript.trim());
  const lower = cleaned.toLowerCase();
  const notes: string[] = [];

  // 1. Extract product name
  let productName: string | null = null;
  let productNameKn: string | null = null;
  for (const entry of PRODUCT_DICTIONARY) {
    if (entry.aliases.some((alias) => lower.includes(alias.toLowerCase()))) {
      productName = entry.english;
      productNameKn = entry.kannada;
      notes.push(`Matched product "${entry.english}"`);
      break;
    }
  }

  // 2. Extract availability status
  let availability: AvailabilityStatus | null = null;
  const outOfStockRegex =
    /ಲಭ್ಯವಿಲ್ಲ|ಇಲ್ಲ|ಖಾಲಿಯಾಗಿದೆ|ಖಾಲಿ|stock\s*out|out\s*of\s*stock|unavailable|not\s*available|no\s*stock|finished|sold\s*out/i;
  const limitedStockRegex = /ಕಡಿಮೆ|ಸೀಮಿತ|limited|low\s*stock|few\s*left|running\s*low/i;
  const availableRegex = /ಲಭ್ಯವಿದೆ|ಇದೆ|available|in\s*stock|ready/i;

  if (outOfStockRegex.test(cleaned)) {
    availability = 'OUT_OF_STOCK';
    notes.push('Detected out-of-stock intent');
  } else if (limitedStockRegex.test(cleaned)) {
    availability = 'LIMITED_STOCK';
    notes.push('Detected limited-stock intent');
  } else if (availableRegex.test(cleaned)) {
    availability = 'AVAILABLE';
    notes.push('Detected available intent');
  }

  // 3. Extract unit
  let unit: ProductUnit | null = null;
  for (const item of UNIT_PATTERNS) {
    if (item.regex.test(cleaned)) {
      unit = item.unit;
      notes.push(`Detected unit "${item.unit}"`);
      break;
    }
  }

  // 4. Extract price (e.g., "price is 30 rupees", "ಬೆಲೆ 30 ರೂಪಾಯಿ", "₹30")
  // Reject negative numbers explicitly so invalid negative inputs are never silently converted to positive
  let price: number | null = null;
  const priceMatch =
    cleaned.match(/(?:ಬೆಲೆ|price|rate|cost|ದರ)\s*(?:is|ಆಗಿದೆ|=|:)?\s*(?:₹|rs\.?|rupees?|ರೂಪಾಯಿ|ರೂ\.?)?\s*(-?\d+(?:\.\d{1,2})?)/i) ||
    cleaned.match(/(?:₹|rs\.?)\s*(-?\d+(?:\.\d{1,2})?)/i) ||
    cleaned.match(/(-?\d+(?:\.\d{1,2})?)\s*(?:rupees?|rs\.?|ರೂಪಾಯಿ|ರೂ\.?)/i);

  if (priceMatch) {
    const val = Number(priceMatch[1]);
    if (val > 0) {
      price = val;
      notes.push(`Extracted price ₹${price}`);
    } else {
      notes.push('Ignored non-positive price value');
    }
  }

  // 5. Extract stock quantity (e.g., "stock is 20 kg", "ಸ್ಟಾಕ್ 20 ಕೆಜಿ", "20 kg")
  let quantity: number | null = null;
  const stockMatch =
    cleaned.match(/(?:ಸ್ಟಾಕ್|stock|quantity|qty|ಪ್ರಮಾಣ)\s*(?:is|ಆಗಿದೆ|=|:)?\s*(-?\d+(?:\.\d{1,2})?)/i) ||
    cleaned.match(/(-?\d+(?:\.\d{1,2})?)\s*(?:kg|kgs|kilo|kilos|kilogram|kilograms|g|gm|gram|grams|liter|litre|dozen|bunch|pack|packet|piece|pieces|ಕೆಜಿ|ಕಿಲೋ|ಗ್ರಾಂ|ಲೀಟರ್|ಡಜನ್|ಕಟ್ಟು|ಪ್ಯಾಕ್)/i);

  if (stockMatch) {
    const num = Number(stockMatch[1]);
    if (num < 0) {
      notes.push('Ignored negative quantity value');
    } else if (price === null || num !== price || /stock|ಸ್ಟಾಕ್|kg|ಕೆಜಿ|liter|ಲೀಟರ್|pack|bunch|dozen/i.test(cleaned)) {
      quantity = num;
      notes.push(`Extracted quantity ${quantity}`);
      if (!availability) {
        availability = quantity <= 0 ? 'OUT_OF_STOCK' : quantity <= 10 ? 'LIMITED_STOCK' : 'AVAILABLE';
      }
    }
  } else if (availability === 'OUT_OF_STOCK') {
    quantity = 0;
  }

  return {
    rawTranscript,
    language,
    productName,
    productNameKn,
    quantity,
    unit,
    price,
    availability,
    confidenceNotes: notes,
  };
}

export const VOICE_SAMPLE_COMMANDS = {
  'kn-IN': [
    'ಟೊಮೇಟೊ ಸ್ಟಾಕ್ 20 ಕೆಜಿ ಇದೆ',
    'ಈರುಳ್ಳಿ ಇಂದು ಲಭ್ಯವಿಲ್ಲ',
    'ಆಲೂಗಡ್ಡೆ ಬೆಲೆ 30 ರೂಪಾಯಿ',
    'ಕೊತ್ತಂಬರಿ ಸೊಪ್ಪು ಸೀಮಿತ ಸ್ಟಾಕ್ 5 ಕಟ್ಟು',
  ],
  'en-IN': [
    'Tomato stock is 20 kilograms',
    'Onions are unavailable today',
    'Potato price is 30 rupees',
    'Fresh Paneer limited stock 4 packs',
  ],
};
