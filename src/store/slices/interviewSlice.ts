import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { InterviewSession, ChatMessage } from '../../types';

interface InterviewState {
  currentSession?: InterviewSession;
  isInterviewActive: boolean;
  currentQuestionStartTime?: number;
}

const initialState: InterviewState = {
  currentSession: undefined,
  isInterviewActive: false,
  currentQuestionStartTime: undefined,
};

const interviewSlice = createSlice({
  name: 'interview',
  initialState,
  reducers: {
    startInterview: (state, action: PayloadAction<InterviewSession>) => {
      state.currentSession = action.payload;
      state.isInterviewActive = true;
      state.currentQuestionStartTime = Date.now();
    },
    pauseInterview: (state) => {
      if (state.currentSession) {
        state.currentSession.status = 'paused';
      }
      state.isInterviewActive = false;
    },
    resumeInterview: (state) => {
      if (state.currentSession) {
        state.currentSession.status = 'in-progress';
      }
      state.isInterviewActive = true;
      state.currentQuestionStartTime = Date.now();
    },
    completeInterview: (state) => {
      if (state.currentSession) {
        state.currentSession.status = 'completed';
        state.currentSession.endTime = new Date().toISOString();
      }
      state.isInterviewActive = false;
      state.currentQuestionStartTime = undefined;
    },
    updateCurrentQuestion: (state, action: PayloadAction<{ questionIndex: number; answer?: string; score?: number; timeSpent?: number }>) => {
      if (state.currentSession) {
        const { questionIndex, answer, score, timeSpent } = action.payload;
        if (state.currentSession.questions[questionIndex]) {
          if (answer !== undefined) {
            state.currentSession.questions[questionIndex].answer = answer;
          }
          if (score !== undefined) {
            state.currentSession.questions[questionIndex].score = score;
          }
          if (timeSpent !== undefined) {
            state.currentSession.questions[questionIndex].timeSpent = timeSpent;
          }
        }
      }
    },
    moveToNextQuestion: (state) => {
      if (state.currentSession && state.currentSession.currentQuestionIndex < state.currentSession.questions.length - 1) {
        state.currentSession.currentQuestionIndex += 1;
        state.currentQuestionStartTime = Date.now();
      }
    },
    addChatMessage: (state, action: PayloadAction<ChatMessage>) => {
      if (state.currentSession) {
        state.currentSession.chatHistory.push(action.payload);
      }
    },
    updateSessionScore: (state, action: PayloadAction<number>) => {
      if (state.currentSession) {
        state.currentSession.totalScore = action.payload;
      }
    },
    clearCurrentSession: (state) => {
      state.currentSession = undefined;
      state.isInterviewActive = false;
      state.currentQuestionStartTime = undefined;
    },
    restoreInterviewSession: (state, action: PayloadAction<{ candidateId: string; interview: any }>) => {
      const { candidateId, interview } = action.payload;
      state.currentSession = {
        id: interview.id || `interview-${candidateId}-${Date.now()}`,
        candidateId,
        questions: interview.questions,
        chatHistory: interview.chatHistory || [],
        currentQuestionIndex: interview.currentQuestionIndex || 0,
        status: 'in-progress',
        startTime: interview.startTime,
        totalScore: interview.totalScore,
      };
      state.isInterviewActive = true;
      state.currentQuestionStartTime = Date.now();
    },
  },
});

export const {
  startInterview,
  pauseInterview,
  resumeInterview,
  completeInterview,
  updateCurrentQuestion,
  moveToNextQuestion,
  addChatMessage,
  updateSessionScore,
  clearCurrentSession,
  restoreInterviewSession,
} = interviewSlice.actions;

export default interviewSlice.reducer;