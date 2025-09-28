import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { Candidate } from '../../types';

interface CandidatesState {
  candidates: Candidate[];
  selectedCandidate?: Candidate;
}

const initialState: CandidatesState = {
  candidates: [],
  selectedCandidate: undefined,
};

const candidatesSlice = createSlice({
  name: 'candidates',
  initialState,
  reducers: {
    addCandidate: (state, action: PayloadAction<Candidate>) => {
      state.candidates.push(action.payload);
    },
    updateCandidate: (state, action: PayloadAction<Partial<Candidate> & { id: string }>) => {
      const index = state.candidates.findIndex(c => c.id === action.payload.id);
      if (index !== -1) {
        state.candidates[index] = { ...state.candidates[index], ...action.payload };
      }
    },
    setSelectedCandidate: (state, action: PayloadAction<Candidate | undefined>) => {
      state.selectedCandidate = action.payload;
    },
    deleteCandidate: (state, action: PayloadAction<string>) => {
      state.candidates = state.candidates.filter(c => c.id !== action.payload);
      if (state.selectedCandidate?.id === action.payload) {
        state.selectedCandidate = undefined;
      }
    },
    clearAllCandidates: (state) => {
      state.candidates = [];
      state.selectedCandidate = undefined;
    },
  },
});

export const {
  addCandidate,
  updateCandidate,
  setSelectedCandidate,
  deleteCandidate,
  clearAllCandidates,
} = candidatesSlice.actions;

export default candidatesSlice.reducer;