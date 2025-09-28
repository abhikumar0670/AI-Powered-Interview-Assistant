import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

interface UIState {
  activeTab: 'interviewee' | 'interviewer';
  isLoading: boolean;
  error?: string;
  showWelcomeBack: boolean;
  isResumeUploading: boolean;
  searchQuery: string;
  sortBy: 'name' | 'score' | 'createdAt';
  sortOrder: 'asc' | 'desc';
}

const initialState: UIState = {
  activeTab: 'interviewee',
  isLoading: false,
  error: undefined,
  showWelcomeBack: false,
  isResumeUploading: false,
  searchQuery: '',
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setActiveTab: (state, action: PayloadAction<'interviewee' | 'interviewer'>) => {
      state.activeTab = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | undefined>) => {
      state.error = action.payload;
    },
    setShowWelcomeBack: (state, action: PayloadAction<boolean>) => {
      state.showWelcomeBack = action.payload;
    },
    setResumeUploading: (state, action: PayloadAction<boolean>) => {
      state.isResumeUploading = action.payload;
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    setSortBy: (state, action: PayloadAction<'name' | 'score' | 'createdAt'>) => {
      state.sortBy = action.payload;
    },
    setSortOrder: (state, action: PayloadAction<'asc' | 'desc'>) => {
      state.sortOrder = action.payload;
    },
    clearError: (state) => {
      state.error = undefined;
    },
  },
});

export const {
  setActiveTab,
  setLoading,
  setError,
  setShowWelcomeBack,
  setResumeUploading,
  setSearchQuery,
  setSortBy,
  setSortOrder,
  clearError,
} = uiSlice.actions;

export default uiSlice.reducer;