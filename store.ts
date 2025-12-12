import { create } from 'zustand';
import { HandGesture, AppState } from './types';

interface AppStore {
  appState: AppState;
  setAppState: (state: AppState) => void;
  
  gesture: HandGesture;
  setGesture: (gesture: HandGesture) => void;
  
  handPosition: { x: number; y: number };
  setHandPosition: (pos: { x: number; y: number }) => void;

  // Track hand size (0 to ~1) to detect proximity to camera
  handSize: number;
  setHandSize: (size: number) => void;

  // The interpolation factor (0 = Scatter, 1 = Tree)
  formationFactor: number;
  setFormationFactor: (factor: number) => void;

  cameraRotation: number;
  setCameraRotation: (rot: number) => void;

  // User uploaded photos
  userPhotos: string[];
  setUserPhotos: (photos: string[]) => void;
}

export const useStore = create<AppStore>((set) => ({
  appState: AppState.LOADING,
  setAppState: (state) => set({ appState: state }),
  
  gesture: HandGesture.NONE,
  setGesture: (gesture) => set({ gesture }),
  
  handPosition: { x: 0, y: 0 },
  setHandPosition: (pos) => set({ handPosition: pos }),

  handSize: 0,
  setHandSize: (handSize) => set({ handSize }),

  formationFactor: 0, // Start Scattered for entrance animation
  setFormationFactor: (formationFactor) => set({ formationFactor }),

  cameraRotation: 0,
  setCameraRotation: (cameraRotation) => set({ cameraRotation }),

  userPhotos: [],
  setUserPhotos: (userPhotos) => set({ userPhotos }),
}));