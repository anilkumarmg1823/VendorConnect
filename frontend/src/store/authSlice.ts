import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { api, getErrorMessage } from '@/services/api';
import { disconnectSocket } from '@/services/socket';
import type { Language, User } from '@/types';

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  initialized: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: typeof window !== 'undefined' ? localStorage.getItem('vc_token') : null,
  loading: false,
  initialized: false,
  error: null,
};

export const fetchCurrentUser = createAsyncThunk('auth/fetchMe', async (_, { rejectWithValue }) => {
  try {
    const token = localStorage.getItem('vc_token');
    if (!token) return null;
    const res = await api.get('/auth/me');
    return res.data.data as User;
  } catch (err) {
    localStorage.removeItem('vc_token');
    return rejectWithValue(getErrorMessage(err));
  }
});

export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const res = await api.post('/auth/login', credentials);
      const { user, token } = res.data.data as { user: User; token: string };
      localStorage.setItem('vc_token', token);
      return { user, token };
    } catch (err) {
      return rejectWithValue(getErrorMessage(err));
    }
  }
);

export const updateUserLanguage = createAsyncThunk(
  'auth/updateLanguage',
  async (language: Language, { getState }) => {
    const state = getState() as { auth: AuthState };
    if (state.auth.token) {
      await api.patch('/auth/language', { language });
    }
    return language;
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action: PayloadAction<{ user: User; token: string }>) {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.error = null;
      state.initialized = true;
      localStorage.setItem('vc_token', action.payload.token);
    },
    setUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
    },
    logout(state) {
      state.user = null;
      state.token = null;
      state.error = null;
      localStorage.removeItem('vc_token');
      disconnectSocket();
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.user = action.payload;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.loading = false;
        state.initialized = true;
        state.user = null;
        state.token = null;
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.initialized = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Login failed';
      })
      .addCase(updateUserLanguage.fulfilled, (state, action) => {
        if (state.user) {
          state.user.language = action.payload;
        }
      });
  },
});

export const { setCredentials, setUser, logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
