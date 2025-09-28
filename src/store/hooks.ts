import { useDispatch, useSelector } from 'react-redux';
import type { TypedUseSelectorHook } from 'react-redux';
import type { RootState, AppDispatch } from './index';

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

// Type-safe selectors with fallbacks for Redux Persist
export const selectCandidates = (state: RootState) => {
  return (state as any).candidates || { candidates: [], selectedCandidate: undefined };
};

export const selectInterview = (state: RootState) => {
  return (state as any).interview || { currentSession: undefined, isInterviewActive: false };
};

export const selectUI = (state: RootState) => {
  return (state as any).ui || { 
    activeTab: 'interviewee', 
    isLoading: false, 
    showWelcomeBack: false,
    isResumeUploading: false,
    searchQuery: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  };
};

export const selectTimer = (state: RootState) => {
  return (state as any).timer || { 
    timeRemaining: 0, 
    isActive: false, 
    isPaused: false,
    totalTime: 0
  };
};