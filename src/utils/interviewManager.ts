import { v4 as uuidv4 } from 'uuid';
import type { Candidate, InterviewSession, InterviewQuestion, ChatMessage } from '../types';
import { AIService } from '../services/aiService';

export class InterviewManager {
  public static createCandidate(
    name: string,
    email: string,
    phone: string,
    resumeFile?: File,
    resumeText?: string
  ): Candidate {
    return {
      id: uuidv4(),
      name,
      email,
      phone,
      resumeFile,
      resumeText,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
  }

  public static createInterviewSession(candidateId: string): InterviewSession {
    console.log('Creating interview session for candidate:', candidateId);
    const questions = AIService.generateInterviewQuestions();
    console.log('Generated questions:', questions);
    
    const session = {
      id: uuidv4(),
      candidateId,
      questions,
      currentQuestionIndex: 0,
      startTime: new Date().toISOString(),
      status: 'in-progress' as const,
      totalScore: 0,
      chatHistory: [],
    };
    
    console.log('Created interview session:', session);
    return session;
  }

  public static createChatMessage(
    type: 'system' | 'user' | 'bot',
    content: string,
    metadata?: ChatMessage['metadata']
  ): ChatMessage {
    return {
      id: uuidv4(),
      type,
      content,
      timestamp: new Date().toISOString(),
      metadata,
    };
  }

  public static getCurrentQuestion(session: InterviewSession): InterviewQuestion | null {
    if (session.currentQuestionIndex >= session.questions.length) {
      return null;
    }
    return session.questions[session.currentQuestionIndex];
  }

  public static submitAnswer(
    session: InterviewSession,
    answer: string,
    timeSpent: number
  ): InterviewSession {
    const currentQuestion = this.getCurrentQuestion(session);
    if (!currentQuestion) {
      return session;
    }

    // Score the answer
    const score = AIService.scoreAnswer(currentQuestion, answer);
    
    // Update the question with answer and score
    const updatedQuestions = [...session.questions];
    updatedQuestions[session.currentQuestionIndex] = {
      ...currentQuestion,
      answer,
      score,
      timeSpent,
    };

    // Create updated session
    const isLastQuestion = session.currentQuestionIndex >= session.questions.length - 1;
    const newSession: InterviewSession = {
      ...session,
      questions: updatedQuestions,
      currentQuestionIndex: isLastQuestion ? session.currentQuestionIndex : session.currentQuestionIndex + 1,
      status: isLastQuestion ? 'completed' : session.status,
      endTime: isLastQuestion ? new Date().toISOString() : session.endTime,
      totalScore: isLastQuestion ? AIService.calculateTotalScore(updatedQuestions) : session.totalScore,
    };

    return newSession;
  }

  public static getInterviewProgress(session: InterviewSession): {
    completed: number;
    total: number;
    percentage: number;
  } {
    const completedQuestions = session.questions.filter(q => q.answer !== undefined).length;
    const totalQuestions = session.questions.length;
    
    return {
      completed: completedQuestions,
      total: totalQuestions,
      percentage: Math.round((completedQuestions / totalQuestions) * 100),
    };
  }

  public static getTimeSpentTotal(session: InterviewSession): number {
    return session.questions.reduce((total, q) => total + (q.timeSpent || 0), 0);
  }

  public static isInterviewComplete(session: InterviewSession): boolean {
    return session.currentQuestionIndex >= session.questions.length || session.status === 'completed';
  }
}