import OpenAI from 'openai';

// Enhanced AI service with OpenAI integration
interface AIQuestion {
  id: string;
  text: string;
  type: 'technical' | 'behavioral' | 'general';
  difficulty: 'easy' | 'medium' | 'hard';
  expectedKeywords: string[];
}

interface AIEvaluation {
  score: number; // 0-100
  feedback: string;
  strengths: string[];
  improvements: string[];
  keywordMatch: number; // 0-100 percentage
}

interface CandidateSummary {
  overallScore: number;
  technicalSkills: string[];
  strengths: string[];
  improvements: string[];
  recommendation: 'hire' | 'maybe' | 'pass';
  feedback: string;
}

class AIService {
  private openai: OpenAI | null = null;
  private usedQuestions: Set<string> = new Set();
  private questionCounter = 1;
  private useOpenAI: boolean;

  constructor() {
    this.useOpenAI = import.meta.env.VITE_USE_OPENAI === 'true';
    
    if (this.useOpenAI && import.meta.env.VITE_OPENAI_API_KEY) {
      try {
        this.openai = new OpenAI({
          apiKey: import.meta.env.VITE_OPENAI_API_KEY,
          dangerouslyAllowBrowser: true
        });
        console.log('🤖 AI Service: OpenAI initialized successfully');
      } catch (error) {
        console.error('❌ AI Service: Failed to initialize OpenAI:', error);
        this.useOpenAI = false;
      }
    } else {
      console.log('🤖 AI Service: Using mock AI service');
    }
  }

  async generateQuestion(position: string, resumeContent?: string, previousQuestions?: string[]): Promise<AIQuestion> {
    console.log('🤖 AI Service: Generating question for position:', position);
    
    if (this.useOpenAI && this.openai) {
      return this.generateOpenAIQuestion(position, resumeContent, previousQuestions);
    } else {
      return this.generateMockQuestion(position, resumeContent, previousQuestions);
    }
  }

  private async generateOpenAIQuestion(position: string, resumeContent?: string, previousQuestions?: string[]): Promise<AIQuestion> {
    try {
      const previousQuestionsText = previousQuestions?.join('\n- ') || 'None';
      const resumeText = resumeContent ? `Resume Content: ${resumeContent.slice(0, 1000)}...` : 'No resume provided';
      
      const prompt = `You are an expert interviewer conducting a professional interview for a ${position} position. 

${resumeText}

Previous questions asked:
- ${previousQuestionsText}

Generate ONE interview question that is:
1. Relevant to the ${position} role
2. Personalized based on the candidate's resume (if provided)
3. Different from previously asked questions
4. Professional and appropriate for a job interview
5. Question difficulty should progress (start easy, get harder)

Current question number: ${this.questionCounter}

Please provide your response in this exact JSON format:
{
  "text": "Your interview question here",
  "type": "technical|behavioral|general",
  "difficulty": "easy|medium|hard",
  "expectedKeywords": ["keyword1", "keyword2", "keyword3"]
}`;

      const completion = await this.openai!.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 300
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) throw new Error('No response from OpenAI');

      // Parse the JSON response
      const questionData = JSON.parse(response);
      
      const question: AIQuestion = {
        id: `openai_${this.questionCounter}_${Date.now()}`,
        text: questionData.text,
        type: questionData.type,
        difficulty: questionData.difficulty,
        expectedKeywords: questionData.expectedKeywords || []
      };

      this.questionCounter++;
      console.log('🤖 AI Service: OpenAI question generated:', question.text);
      return question;

    } catch (error) {
      console.error('❌ AI Service: OpenAI question generation failed:', error);
      // Fallback to mock question
      return this.generateMockQuestion(position, resumeContent, previousQuestions);
    }
  }

  async evaluateAnswer(question: string, answer: string, resumeContent?: string): Promise<AIEvaluation> {
    console.log('🤖 AI Service: Evaluating answer for question:', question);
    
    if (this.useOpenAI && this.openai) {
      return this.evaluateWithOpenAI(question, answer, resumeContent);
    } else {
      return this.evaluateWithMock(question, answer, resumeContent);
    }
  }

  private async evaluateWithOpenAI(question: string, answer: string, resumeContent?: string): Promise<AIEvaluation> {
    try {
      const resumeText = resumeContent ? `\nCandidate's Resume Context: ${resumeContent.slice(0, 500)}...` : '';
      
      const prompt = `You are an expert interviewer evaluating a candidate's interview answer. Please provide a thorough, professional evaluation.

Interview Question: "${question}"
Candidate's Answer: "${answer}"${resumeText}

Please evaluate this answer and provide your response in this exact JSON format:
{
  "score": 85,
  "feedback": "Detailed feedback about the answer quality, covering strengths and areas for improvement",
  "strengths": ["strength1", "strength2", "strength3"],
  "improvements": ["improvement1", "improvement2"],
  "keywordMatch": 75
}

Scoring criteria:
- 90-100: Exceptional answer, exceeds expectations
- 80-89: Strong answer, meets all requirements
- 70-79: Good answer, meets most requirements
- 60-69: Adequate answer, meets basic requirements
- Below 60: Needs improvement

Consider:
- Technical accuracy (if applicable)
- Communication clarity
- Depth of knowledge
- Examples and specifics
- Professional presentation
- Relevance to the question`;

      const completion = await this.openai!.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 500
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) throw new Error('No response from OpenAI');

      const evaluation = JSON.parse(response);
      
      console.log('🤖 AI Service: OpenAI evaluation completed. Score:', evaluation.score);
      return evaluation;

    } catch (error) {
      console.error('❌ AI Service: OpenAI evaluation failed:', error);
      // Fallback to mock evaluation
      return this.evaluateWithMock(question, answer, resumeContent);
    }
  }

  async generateSummary(candidateName: string, position: string, answers: any[], resumeContent?: string): Promise<CandidateSummary> {
    console.log('🤖 AI Service: Generating summary for candidate:', candidateName);
    
    if (this.useOpenAI && this.openai) {
      return this.generateOpenAISummary(candidateName, position, answers, resumeContent);
    } else {
      return this.generateMockSummary(candidateName, position, answers, resumeContent);
    }
  }

  private async generateOpenAISummary(candidateName: string, position: string, answers: any[], resumeContent?: string): Promise<CandidateSummary> {
    try {
      const interviewData = answers.map((answer, index) => 
        `Q${index + 1}: ${answer.question}\nA${index + 1}: ${answer.answer}\nScore: ${answer.evaluation?.score || 0}`
      ).join('\n\n');

      const resumeText = resumeContent ? `\nResume Summary: ${resumeContent.slice(0, 800)}...` : '';
      
      const prompt = `You are an expert interviewer providing a comprehensive summary for a candidate who just completed an interview.

Candidate: ${candidateName}
Position: ${position}${resumeText}

Interview Performance:
${interviewData}

Please provide a professional, comprehensive summary in this exact JSON format:
{
  "overallScore": 85,
  "technicalSkills": ["skill1", "skill2", "skill3", "skill4"],
  "strengths": ["strength1", "strength2", "strength3"],
  "improvements": ["improvement1", "improvement2", "improvement3"],
  "recommendation": "hire|maybe|pass",
  "feedback": "Comprehensive feedback paragraph covering overall performance, key observations, and recommendation rationale"
}

Recommendation Guidelines:
- "hire": Strong candidate, recommend immediate hire (score 80+)
- "maybe": Good candidate with some reservations (score 60-79)
- "pass": Not recommended at this time (score below 60)

Focus on:
- Overall interview performance
- Technical competency for the role
- Communication skills
- Cultural fit indicators
- Specific examples from their answers
- Actionable improvement areas`;

      const completion = await this.openai!.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 800
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) throw new Error('No response from OpenAI');

      const summary = JSON.parse(response);
      
      console.log('🤖 AI Service: OpenAI summary generated. Overall score:', summary.overallScore);
      return summary;

    } catch (error) {
      console.error('❌ AI Service: OpenAI summary generation failed:', error);
      // Fallback to mock summary
      return this.generateMockSummary(candidateName, position, answers, resumeContent);
    }
  }

  // Mock AI methods (fallback implementations)
  private async generateMockQuestion(position: string, _resumeContent?: string, _previousQuestions?: string[]): Promise<AIQuestion> {
    const mockQuestions = this.getMockQuestions(position);
    const availableQuestions = mockQuestions.filter(q => !this.usedQuestions.has(q.id));
    
    if (availableQuestions.length === 0) {
      this.usedQuestions.clear();
      return mockQuestions[0];
    }

    const selectedQuestion = availableQuestions[Math.floor(Math.random() * availableQuestions.length)];
    this.usedQuestions.add(selectedQuestion.id);
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    return selectedQuestion;
  }

  private async evaluateWithMock(_question: string, _answer: string, _resumeContent?: string): Promise<AIEvaluation> {
    const score = Math.min(Math.max(Math.floor(Math.random() * 40) + 60, 0), 100);
    
    await new Promise(resolve => setTimeout(resolve, 800));
    
    return {
      score,
      feedback: score >= 80 ? 'Excellent answer!' : score >= 60 ? 'Good answer with room for improvement.' : 'Needs improvement.',
      strengths: ['Clear communication', 'Relevant points'],
      improvements: ['Add more examples', 'Elaborate on concepts'],
      keywordMatch: Math.floor(Math.random() * 40) + 60
    };
  }

  private async generateMockSummary(candidateName: string, _position: string, answers: any[], _resumeContent?: string): Promise<CandidateSummary> {
    const scores = answers.map(a => a.evaluation?.score || 0);
    const overallScore = scores.length > 0 ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : 0;
    
    let recommendation: 'hire' | 'maybe' | 'pass';
    if (overallScore >= 80) recommendation = 'hire';
    else if (overallScore >= 60) recommendation = 'maybe';
    else recommendation = 'pass';

    await new Promise(resolve => setTimeout(resolve, 1200));

    return {
      overallScore,
      technicalSkills: ['Communication', 'Problem Solving', 'Technical Knowledge'],
      strengths: ['Shows understanding', 'Professional demeanor'],
      improvements: ['Practice technical concepts', 'Provide more examples'],
      recommendation,
      feedback: `${candidateName} completed the interview with an overall score of ${overallScore}%.`
    };
  }

  private getMockQuestions(position: string): AIQuestion[] {
    const questionPools = {
      'Software Developer': [
        {
          id: 'sd1',
          text: 'Explain the difference between var, let, and const in JavaScript.',
          type: 'technical' as const,
          difficulty: 'medium' as const,
          expectedKeywords: ['scope', 'hoisting', 'block scope']
        },
        {
          id: 'sd2',
          text: 'How would you optimize a slow-loading web application?',
          type: 'technical' as const,
          difficulty: 'medium' as const,
          expectedKeywords: ['optimization', 'performance', 'caching']
        }
      ],
      'Default': [
        {
          id: 'gen1',
          text: 'Tell me about yourself and your professional background.',
          type: 'general' as const,
          difficulty: 'easy' as const,
          expectedKeywords: ['experience', 'background', 'skills']
        }
      ]
    };

    return questionPools[position as keyof typeof questionPools] || questionPools.Default;
  }

  resetQuestions(): void {
    this.usedQuestions.clear();
    this.questionCounter = 1;
    console.log('🤖 AI Service: Question pool and counter reset');
  }

  // Advanced AI functions for better evaluation
  async generateQuestionFromResume(
    resumeText: string,
    difficulty: 'easy' | 'medium' | 'hard',
    position: string = 'Software Developer'
  ): Promise<string> {
    console.log('🤖 AI Service: Generating resume-based question, difficulty:', difficulty);
    
    if (this.useOpenAI && this.openai) {
      try {
        const prompt = `You are an expert technical interviewer for a ${position} role. A candidate has submitted a resume with the following content:
---
${resumeText.slice(0, 2000)}
---
Based on the skills, projects, and experience in their resume, generate one single, ${difficulty}-difficulty technical question that:
1. Tests knowledge directly related to their listed skills/technologies
2. Is appropriate for a ${position} interview
3. Matches ${difficulty} difficulty level
4. Can be answered in 1-3 minutes

Return only the question text, nothing else.`;

        const completion = await this.openai!.chat.completions.create({
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.7,
          max_tokens: 200
        });

        const question = completion.choices[0]?.message?.content?.trim();
        if (!question) throw new Error('No question generated');

        console.log('🤖 AI Service: Resume-based question generated:', question);
        return question;

      } catch (error) {
        console.error('❌ AI Service: Resume-based question generation failed:', error);
        // Fallback to basic question
        return this.getFallbackQuestion(difficulty);
      }
    } else {
      return this.getFallbackQuestion(difficulty);
    }
  }

  async evaluateAnswerIntelligently(
    question: string,
    answer: string,
    expectedDifficulty: 'easy' | 'medium' | 'hard',
    resumeContext?: string
  ): Promise<{ score: number; feedback: string; strengths: string[]; improvements: string[] }> {
    console.log('🤖 AI Service: Intelligent answer evaluation for:', question);
    
    if (this.useOpenAI && this.openai) {
      try {
        const contextInfo = resumeContext ? `\nCandidate's Background: ${resumeContext.slice(0, 500)}...` : '';
        
        const prompt = `You are an expert technical interviewer evaluating a candidate's answer. Be STRICT and REALISTIC in your evaluation.

Question (${expectedDifficulty} difficulty): "${question}"
Candidate's Answer: "${answer}"${contextInfo}

Evaluate this answer based on:
1. Technical accuracy and correctness
2. Completeness and depth of knowledge
3. Communication clarity
4. Relevance to the question
5. Appropriateness for the difficulty level

SCORING GUIDELINES (be strict):
- 0-20: Wrong, irrelevant, or nonsensical answers (like "hi", "hello", random text)
- 21-40: Partially relevant but mostly incorrect or insufficient
- 41-60: Some correct points but missing key concepts
- 61-80: Good answer with minor gaps or improvements needed
- 81-100: Excellent, comprehensive, technically accurate answer

Provide your evaluation in this JSON format:
{
  "score": [0-100],
  "feedback": "Detailed explanation of why this score was given",
  "strengths": ["strength1", "strength2"],
  "improvements": ["improvement1", "improvement2"]
}`;

        const completion = await this.openai!.chat.completions.create({
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.2,
          max_tokens: 600
        });

        const response = completion.choices[0]?.message?.content;
        if (!response) throw new Error('No evaluation response');

        const evaluation = JSON.parse(response);
        console.log('🤖 AI Service: Intelligent evaluation completed. Score:', evaluation.score);
        return evaluation;

      } catch (error) {
        console.error('❌ AI Service: Intelligent evaluation failed:', error);
        // Fallback to basic evaluation
        return this.getFallbackEvaluation(answer, expectedDifficulty);
      }
    } else {
      return this.getFallbackEvaluation(answer, expectedDifficulty);
    }
  }

  async generateFinalSummaryFromTranscript(
    chatHistory: { author: string; text: string; timestamp?: string }[],
    candidateName: string,
    position: string
  ): Promise<{ score: number; summary: string; recommendation: 'hire' | 'maybe' | 'pass' }> {
    console.log('🤖 AI Service: Generating final summary from transcript');
    
    if (this.useOpenAI && this.openai) {
      try {
        const transcript = chatHistory
          .filter(msg => msg.text && msg.text.trim().length > 0)
          .map(msg => `${msg.author}: ${msg.text}`)
          .join('\n');
        
        const prompt = `You are an expert interviewer conducting a comprehensive evaluation. A candidate named ${candidateName} has completed an interview for a ${position} position. Here is the full transcript:

---
${transcript}
---

Based on this complete interview transcript, provide:
1. A final score from 0-100 considering:
   - Technical knowledge and accuracy
   - Problem-solving approach
   - Communication skills
   - Depth of understanding
   - Professional demeanor

2. A comprehensive 3-4 sentence summary covering:
   - Overall performance assessment
   - Key strengths demonstrated
   - Areas needing improvement
   - Specific observations from their answers

3. A hiring recommendation:
   - "hire": Strong candidate, recommend immediate hire (score 75+)
   - "maybe": Potential candidate, needs further evaluation (score 50-74)
   - "pass": Not recommended at this time (score below 50)

Format as JSON:
{
  "score": [0-100],
  "summary": "Comprehensive evaluation summary",
  "recommendation": "hire|maybe|pass"
}`;

        const completion = await this.openai!.chat.completions.create({
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: prompt }],
          temperature: 0.3,
          max_tokens: 800
        });

        const response = completion.choices[0]?.message?.content;
        if (!response) throw new Error('No summary response');

        const summary = JSON.parse(response);
        console.log('🤖 AI Service: Final summary generated. Score:', summary.score);
        return summary;

      } catch (error) {
        console.error('❌ AI Service: Final summary generation failed:', error);
        // Fallback to basic summary
        return this.getFallbackSummary(chatHistory, candidateName);
      }
    } else {
      return this.getFallbackSummary(chatHistory, candidateName);
    }
  }

  private getFallbackQuestion(difficulty: string): string {
    const questions = {
      easy: "What is the difference between let, const, and var in JavaScript?",
      medium: "Explain the React component lifecycle and the useEffect hook.",
      hard: "Design a scalable system for a real-time chat application."
    };
    return questions[difficulty as keyof typeof questions] || questions.easy;
  }

  private getFallbackEvaluation(answer: string, _difficulty: string): { score: number; feedback: string; strengths: string[]; improvements: string[] } {
    const trimmedAnswer = answer.trim().toLowerCase();
    
    // Very strict evaluation for basic/nonsensical answers
    if (!trimmedAnswer || trimmedAnswer.length < 10 || 
        /^(hi|hello|hey|hii+|hel+o+|what|up|test|abc|123)+$/i.test(trimmedAnswer)) {
      return {
        score: 0,
        feedback: "This answer appears to be a greeting, test input, or not a genuine attempt to answer the technical question.",
        strengths: [],
        improvements: ["Provide a technical answer that addresses the question", "Demonstrate knowledge of the topic", "Give specific examples or explanations"]
      };
    }

    // Basic scoring for other answers
    const words = answer.split(/\s+/).length;
    let score = Math.min(Math.max(words * 2, 10), 60); // Cap at 60 for fallback

    return {
      score,
      feedback: `Answer provided but needs more technical depth and accuracy. Consider elaborating on key concepts.`,
      strengths: ["Attempted to provide an answer"],
      improvements: ["Add more technical details", "Provide specific examples", "Explain concepts more thoroughly"]
    };
  }

  private getFallbackSummary(_chatHistory: any[], candidateName: string): { score: number; summary: string; recommendation: 'hire' | 'maybe' | 'pass' } {
    const averageScore = 30; // Conservative fallback score
    return {
      score: averageScore,
      summary: `${candidateName} completed the interview. Technical evaluation indicates need for further assessment of core skills and communication.`,
      recommendation: 'maybe'
    };
  }

  // Legacy API compatibility methods for existing code
  static generateInterviewQuestions() {
    const questions = [];
    const questionPools = [
      { text: "What is the difference between let, const, and var in JavaScript?", difficulty: 'easy' as const, timeLimit: 20 },
      { text: "Explain what React is and its main benefits.", difficulty: 'easy' as const, timeLimit: 20 },
      { text: "Explain the React component lifecycle and the useEffect hook.", difficulty: 'medium' as const, timeLimit: 60 },
      { text: "How would you optimize the performance of a React application?", difficulty: 'medium' as const, timeLimit: 60 },
      { text: "Design a scalable system for a real-time chat application.", difficulty: 'hard' as const, timeLimit: 120 },
      { text: "Explain how you would implement authentication in a full-stack application.", difficulty: 'hard' as const, timeLimit: 120 }
    ];

    for (let i = 0; i < questionPools.length; i++) {
      questions.push({
        id: `q${i + 1}`,
        question: questionPools[i].text,
        difficulty: questionPools[i].difficulty,
        timeLimit: questionPools[i].timeLimit
      });
    }
    return questions;
  }

  static scoreAnswer(question: any, answer: string): number {
    const trimmedAnswer = answer.trim();
    
    if (!trimmedAnswer || 
        trimmedAnswer === '(No answer provided)' || 
        trimmedAnswer === '(No answer provided - time expired)') {
      return 0;
    }

    const isPartialTimeExpired = trimmedAnswer.includes('(incomplete - time expired)');
    const actualAnswer = isPartialTimeExpired ? 
      trimmedAnswer.replace(' (incomplete - time expired)', '').trim() : 
      trimmedAnswer;
    
    const answerLength = actualAnswer.length;
    const words = actualAnswer.split(/\s+/).length;
    
    let baseScore = 0;
    
    switch (question.difficulty) {
      case 'easy':
        baseScore = Math.min(10, (answerLength / 50) * 10);
        if (words >= 5) baseScore += 1;
        if (words >= 10) baseScore += 1;
        break;
      case 'medium':
        baseScore = Math.min(10, (answerLength / 100) * 10);
        if (words >= 10) baseScore += 1;
        if (words >= 20) baseScore += 2;
        if (actualAnswer.includes('example') || actualAnswer.includes('for instance')) baseScore += 1;
        break;
      case 'hard':
        baseScore = Math.min(10, (answerLength / 200) * 10);
        if (words >= 20) baseScore += 1;
        if (words >= 50) baseScore += 3;
        if (actualAnswer.includes('architecture') || actualAnswer.includes('design') || actualAnswer.includes('scalable')) baseScore += 2;
        break;
    }
    
    const technicalKeywords = [
      'react', 'javascript', 'node', 'database', 'api', 'component', 'state',
      'performance', 'optimization', 'security', 'authentication', 'async',
      'promise', 'callback', 'hook', 'props', 'jsx', 'typescript', 'express'
    ];
    
    const lowerAnswer = actualAnswer.toLowerCase();
    const keywordMatches = technicalKeywords.filter(keyword => lowerAnswer.includes(keyword)).length;
    baseScore += Math.min(2, keywordMatches * 0.5);
    
    if (isPartialTimeExpired && baseScore > 0) {
      baseScore = Math.max(1, baseScore * 0.7);
    }
    
    return Math.round(Math.max(0, Math.min(10, baseScore)));
  }

  static calculateTotalScore(questions: any[]): number {
    const totalScore = questions.reduce((sum, q) => sum + (q.score || 0), 0);
    const maxScore = questions.length * 10;
    return Math.round((totalScore / maxScore) * 100);
  }

  static generateCandidateSummary(candidate: any): string {
    if (!candidate.interview) {
      return "No interview data available.";
    }

    const { questions, totalScore } = candidate.interview;
    const completedQuestions = questions.filter((q: any) => q.answer && q.answer.trim().length > 0);
    
    let performanceLevel = 'Poor';
    if (totalScore >= 80) performanceLevel = 'Excellent';
    else if (totalScore >= 60) performanceLevel = 'Good';
    else if (totalScore >= 40) performanceLevel = 'Average';
    else if (totalScore >= 20) performanceLevel = 'Below Average';

    return `${candidate.name} completed ${completedQuestions.length} out of ${questions.length} questions with a total score of ${totalScore}%. Performance level: ${performanceLevel}.`;
  }
}

export const aiService = new AIService();
export { AIService };
export type { AIQuestion, AIEvaluation, CandidateSummary };