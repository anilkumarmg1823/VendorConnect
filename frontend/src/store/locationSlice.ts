import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface LocationState {
  lat: number | null;
  lng: number | null;
  label: string;
  source: 'default' | 'geolocation' | 'manual';
  radiusKm: number;
}

// Default centered on Bengaluru (Gandhi Bazaar / Basavanagudi area where demo vendors live)
const initialState: LocationState = {
  lat: 12.945,
  lng: 77.575,
  label: 'Basavanagudi, Bengaluru',
  source: 'default',
  radiusKm: 15,
};

const locationSlice = createSlice({
  name: 'location',
  initialState,
  reducers: {
    setLocation(
      state,
      action: PayloadAction<{
        lat: number;
        lng: number;
        label: string;
        source: 'default' | 'geolocation' | 'manual';
      }>
    ) {
      state.lat = action.payload.lat;
      state.lng = action.payload.lng;
      state.label = action.payload.label;
      state.source = action.payload.source;
    },
    setRadiusKm(state, action: PayloadAction<number>) {
      state.radiusKm = action.payload;
    },
  },
});

export const { setLocation, setRadiusKm } = locationSlice.actions;
export default locationSlice.reducer;
