import type { InterviewQuestion, QuestionDifficulty, Candidate } from '../types';

// This is a mock AI service. In a real application, you would integrate with OpenAI, Anthropic, or another AI service
export class AIService {
  private static readonly QUESTIONS_POOL = {
    easy: [
      "What is the difference between let, const, and var in JavaScript?",
      "Explain what React is and its main benefits.",
      "What is the purpose of the useState hook in React?",
      "What is the difference between == and === in JavaScript?",
      "What is JSX in React?",
      "Explain the concept of props in React.",
      "What is the difference between synchronous and asynchronous code?",
      "What is the purpose of package.json in a Node.js project?",
    ],
    medium: [
      "Explain the React component lifecycle and the useEffect hook.",
      "What is the difference between REST and GraphQL APIs?",
      "How would you optimize the performance of a React application?",
      "Explain middleware in Express.js and provide an example.",
      "What is the difference between SQL and NoSQL databases?",
      "How would you handle state management in a large React application?",
      "Explain the concept of closures in JavaScript with an example.",
      "What are the benefits of using TypeScript over JavaScript?",
    ],
    hard: [
      "Design a scalable system for a real-time chat application with millions of users.",
      "Explain how you would implement authentication and authorization in a full-stack application.",
      "How would you handle database migrations and versioning in a production environment?",
      "Design a microservices architecture for an e-commerce platform.",
      "Explain how you would implement caching strategies for a high-traffic web application.",
      "How would you optimize database queries for a large dataset?",
      "Design a system for handling file uploads and storage for a web application.",
      "Explain how you would implement real-time features using WebSockets.",
    ],
  };

  private static getRandomQuestion(difficulty: QuestionDifficulty): string {
    const questions = this.QUESTIONS_POOL[difficulty];
    return questions[Math.floor(Math.random() * questions.length)];
  }

  public static generateInterviewQuestions(): InterviewQuestion[] {
    const questions: InterviewQuestion[] = [];
    let questionId = 1;

    // Generate 2 easy questions (20 seconds each)
    for (let i = 0; i < 2; i++) {
      questions.push({
        id: `q${questionId++}`,
        question: this.getRandomQuestion('easy'),
        difficulty: 'easy',
        timeLimit: 20,
      });
    }

    // Generate 2 medium questions (60 seconds each)
    for (let i = 0; i < 2; i++) {
      questions.push({
        id: `q${questionId++}`,
        question: this.getRandomQuestion('medium'),
        difficulty: 'medium',
        timeLimit: 60,
      });
    }

    // Generate 2 hard questions (120 seconds each)
    for (let i = 0; i < 2; i++) {
      questions.push({
        id: `q${questionId++}`,
        question: this.getRandomQuestion('hard'),
        difficulty: 'hard',
        timeLimit: 120,
      });
    }

    return questions;
  }

  public static scoreAnswer(question: InterviewQuestion, answer: string): number {
    // This is a simplified scoring algorithm
    // In a real application, you would use AI to evaluate the answer quality
    
    const trimmedAnswer = answer.trim();
    
    // Give 0 for completely empty answers or explicit "no answer" cases
    if (!trimmedAnswer || 
        trimmedAnswer === '(No answer provided)' || 
        trimmedAnswer === '(No answer provided - time expired)') {
      return 0;
    }

    // Handle partial answers due to timeout
    const isPartialTimeExpired = trimmedAnswer.includes('(incomplete - time expired)');
    const actualAnswer = isPartialTimeExpired ? 
      trimmedAnswer.replace(' (incomplete - time expired)', '').trim() : 
      trimmedAnswer;
    
    const answerLength = actualAnswer.length;
    const words = actualAnswer.split(/\s+/).length;
    
    let baseScore = 0;
    
    // Score based on difficulty and answer quality indicators
    switch (question.difficulty) {
      case 'easy':
        // For easy questions, look for basic understanding
        baseScore = Math.min(10, (answerLength / 50) * 10);
        if (words >= 5) baseScore += 1; // Lower threshold for partial answers
        if (words >= 10) baseScore += 1;
        break;
      
      case 'medium':
        // For medium questions, look for more detailed explanations
        baseScore = Math.min(10, (answerLength / 100) * 10);
        if (words >= 10) baseScore += 1; // Lower threshold for partial
        if (words >= 20) baseScore += 2;
        if (actualAnswer.includes('example') || actualAnswer.includes('for instance')) baseScore += 1;
        break;
      
      case 'hard':
        // For hard questions, look for comprehensive solutions
        baseScore = Math.min(10, (answerLength / 200) * 10);
        if (words >= 20) baseScore += 1; // Lower threshold for partial  
        if (words >= 50) baseScore += 3;
        if (actualAnswer.includes('architecture') || actualAnswer.includes('design') || actualAnswer.includes('scalable')) baseScore += 2;
        break;
    }
    
    // Bonus for technical keywords (use actualAnswer, not the full answer with metadata)
    const technicalKeywords = [
      'react', 'javascript', 'node', 'database', 'api', 'component', 'state',
      'performance', 'optimization', 'security', 'authentication', 'async',
      'promise', 'callback', 'hook', 'props', 'jsx', 'typescript', 'express',
      'mongodb', 'sql', 'nosql', 'rest', 'graphql', 'microservices', 'docker',
      'aws', 'cloud', 'backend', 'frontend', 'fullstack'
    ];
    
    const lowerAnswer = actualAnswer.toLowerCase();
    const keywordMatches = technicalKeywords.filter(keyword => lowerAnswer.includes(keyword)).length;
    baseScore += Math.min(2, keywordMatches * 0.5);
    
    // Apply penalty for partial answers due to timeout (but still give some credit)
    if (isPartialTimeExpired && baseScore > 0) {
      baseScore = Math.max(1, baseScore * 0.7); // Minimum 1 point for effort, 30% penalty for incomplete
    }
    
    return Math.round(Math.max(0, Math.min(10, baseScore)));
  }

  public static calculateTotalScore(questions: InterviewQuestion[]): number {
    const totalScore = questions.reduce((sum, q) => sum + (q.score || 0), 0);
    const maxScore = questions.length * 10;
    return Math.round((totalScore / maxScore) * 100);
  }

  public static generateCandidateSummary(candidate: Candidate): string {
    if (!candidate.interview) {
      return "No interview data available.";
    }

    const { questions, totalScore } = candidate.interview;
    const completedQuestions = questions.filter(q => q.answer && q.answer.trim().length > 0);
    
    let performanceLevel = 'Poor';
    if (totalScore >= 80) performanceLevel = 'Excellent';
    else if (totalScore >= 60) performanceLevel = 'Good';
    else if (totalScore >= 40) performanceLevel = 'Average';
    else if (totalScore >= 20) performanceLevel = 'Below Average';

    const strengths = [];
    const improvements = [];

    // Analyze performance by difficulty
    const easyQuestions = questions.filter(q => q.difficulty === 'easy');
    const mediumQuestions = questions.filter(q => q.difficulty === 'medium');
    const hardQuestions = questions.filter(q => q.difficulty === 'hard');

    const easyAvg = easyQuestions.reduce((sum, q) => sum + (q.score || 0), 0) / easyQuestions.length;
    const mediumAvg = mediumQuestions.reduce((sum, q) => sum + (q.score || 0), 0) / mediumQuestions.length;
    const hardAvg = hardQuestions.reduce((sum, q) => sum + (q.score || 0), 0) / hardQuestions.length;

    if (easyAvg >= 7) strengths.push("solid understanding of basic concepts");
    else improvements.push("basic conceptual knowledge");

    if (mediumAvg >= 6) strengths.push("good problem-solving skills");
    else improvements.push("intermediate problem-solving abilities");

    if (hardAvg >= 5) strengths.push("strong system design thinking");
    else improvements.push("advanced system design concepts");

    const strengthsText = strengths.length > 0 ? ` Strengths: ${strengths.join(', ')}.` : '';
    const improvementsText = improvements.length > 0 ? ` Areas for improvement: ${improvements.join(', ')}.` : '';

    return `${candidate.name} completed ${completedQuestions.length} out of ${questions.length} questions with a total score of ${totalScore}%. Performance level: ${performanceLevel}.${strengthsText}${improvementsText}`;
  }
}