export interface Candidate {
  id: string;
  name: string;
  email: string;
  phone: string;
  resumeFile?: File;
  resumeText?: string;
  score?: number;
  summary?: string;
  status: 'pending' | 'in-progress' | 'completed' | 'paused';
  createdAt: string;
  completedAt?: string;
  interview?: InterviewSession;
}

export interface InterviewSession {
  id: string;
  candidateId: string;
  questions: InterviewQuestion[];
  currentQuestionIndex: number;
  startTime: string;
  endTime?: string;
  status: 'not-started' | 'in-progress' | 'completed' | 'paused';
  totalScore: number;
  chatHistory: ChatMessage[];
}

export interface InterviewQuestion {
  id: string;
  question: string;
  difficulty: 'easy' | 'medium' | 'hard';
  timeLimit: number; // in seconds
  answer?: string;
  score?: number;
  timeSpent?: number;
  feedback?: string;
}

export interface ChatMessage {
  id: string;
  type: 'system' | 'user' | 'bot';
  content: string;
  timestamp: string;
  metadata?: {
    isQuestion?: boolean;
    questionId?: string;
    timeRemaining?: number;
  };
}

export interface ResumeData {
  name?: string;
  email?: string;
  phone?: string;
  text?: string;
}

export interface AppState {
  candidates: Candidate[];
  currentInterview?: InterviewSession;
  ui: {
    activeTab: 'interviewee' | 'interviewer';
    isLoading: boolean;
    error?: string;
    showWelcomeBack: boolean;
  };
}

export interface TimerState {
  timeRemaining: number;
  isActive: boolean;
  isPaused: boolean;
}

export type QuestionDifficulty = 'easy' | 'medium' | 'hard';

export interface QuestionConfig {
  difficulty: QuestionDifficulty;
  timeLimit: number;
  count: number;
}

export const QUESTION_CONFIGS: QuestionConfig[] = [
  { difficulty: 'easy', timeLimit: 20, count: 2 },
  { difficulty: 'medium', timeLimit: 60, count: 2 },
  { difficulty: 'hard', timeLimit: 120, count: 2 },
];