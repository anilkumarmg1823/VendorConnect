import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Language } from '@/types';

interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'info';
}

interface UiState {
  language: Language;
  toasts: ToastMessage[];
  recentVendorIds: string[];
}

const storedLang =
  typeof window !== 'undefined' ? (localStorage.getItem('vc_lang') as Language | null) : null;
const storedRecent =
  typeof window !== 'undefined'
    ? JSON.parse(localStorage.getItem('vc_recent_vendors') || '[]')
    : [];

const initialState: UiState = {
  language: storedLang === 'kn' ? 'kn' : 'en',
  toasts: [],
  recentVendorIds: Array.isArray(storedRecent) ? storedRecent : [],
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setLanguage(state, action: PayloadAction<Language>) {
      state.language = action.payload;
      localStorage.setItem('vc_lang', action.payload);
    },
    addToast(state, action: PayloadAction<Omit<ToastMessage, 'id'>>) {
      state.toasts.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...action.payload,
      });
    },
    removeToast(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
    recordVendorView(state, action: PayloadAction<string>) {
      const id = action.payload;
      state.recentVendorIds = [id, ...state.recentVendorIds.filter((v) => v !== id)].slice(0, 6);
      localStorage.setItem('vc_recent_vendors', JSON.stringify(state.recentVendorIds));
    },
  },
});

export const { setLanguage, addToast, removeToast, recordVendorView } = uiSlice.actions;
export default uiSlice.reducer;
