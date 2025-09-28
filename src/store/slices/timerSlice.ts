import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

interface TimerState {
  timeRemaining: number;
  isActive: boolean;
  isPaused: boolean;
  totalTime: number;
}

const initialState: TimerState = {
  timeRemaining: 0,
  isActive: false,
  isPaused: false,
  totalTime: 0,
};

const timerSlice = createSlice({
  name: 'timer',
  initialState,
  reducers: {
    startTimer: (state, action: PayloadAction<number>) => {
      state.timeRemaining = action.payload;
      state.totalTime = action.payload;
      state.isActive = true;
      state.isPaused = false;
    },
    pauseTimer: (state) => {
      state.isActive = false;
      state.isPaused = true;
    },
    resumeTimer: (state) => {
      state.isActive = true;
      state.isPaused = false;
    },
    tick: (state) => {
      if (state.isActive && state.timeRemaining > 0) {
        state.timeRemaining -= 1;
        
        // Auto-stop timer when it reaches 0
        if (state.timeRemaining === 0) {
          state.isActive = false;
        }
      }
    },
    stopTimer: (state) => {
      state.timeRemaining = 0;
      state.isActive = false;
      state.isPaused = false;
      state.totalTime = 0;
    },
    setTimeRemaining: (state, action: PayloadAction<number>) => {
      state.timeRemaining = action.payload;
    },
  },
});

export const {
  startTimer,
  pauseTimer,
  resumeTimer,
  tick,
  stopTimer,
  setTimeRemaining,
} = timerSlice.actions;

export default timerSlice.reducer;