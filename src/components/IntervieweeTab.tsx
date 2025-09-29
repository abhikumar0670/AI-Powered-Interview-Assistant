import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Card,
  Upload,
  Button,
  Input,
  Form,
  Progress,
  Typography,
  Space,
  message,
  Spin,
  Row,
  Col,

  Tag,
} from 'antd';
import {
  InboxOutlined,
  SendOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { addCandidate, updateCandidate } from '../store/slices/candidatesSlice';
import {
  startInterview,
  pauseInterview,
  resumeInterview,
  completeInterview,
  updateCurrentQuestion,
  moveToNextQuestion,
  addChatMessage,
  updateSessionScore,
} from '../store/slices/interviewSlice';
import { startTimer, stopTimer, tick } from '../store/slices/timerSlice';
import { setResumeUploading, setError, clearError } from '../store/slices/uiSlice';
import { ResumeParser } from '../utils/resumeParser';
import { InterviewManager } from '../utils/interviewManager';
import { TimerUtils } from '../utils/timerUtils';
import { AIService, aiService } from '../services/aiService';
import type { ResumeData } from '../types';

const { Title, Text, Paragraph } = Typography;
const { Dragger } = Upload;
const { TextArea } = Input;

interface IntervieweeTabProps {}

const IntervieweeTab: React.FC<IntervieweeTabProps> = () => {
  const dispatch = useAppDispatch();
  const { candidates } = useAppSelector(state => state.candidates);
  const { currentSession, isInterviewActive } = useAppSelector(state => state.interview);
  const { timeRemaining, isActive: timerActive, totalTime } = useAppSelector(state => state.timer);
  const { isResumeUploading, error } = useAppSelector(state => state.ui);

  const [form] = Form.useForm();
  const [resumeData, setResumeData] = useState<ResumeData | null>(null);
  const [missingFields, setMissingFields] = useState<string[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [showResumeUpload, setShowResumeUpload] = useState(true);
  const [showMissingFields, setShowMissingFields] = useState(false);
  const [showInterview, setShowInterview] = useState(false);
  const timerRef = useRef<any>(null);
  const autoSubmittedRef = useRef<string | null>(null); // Track which question was auto-submitted

  // Sync component state with Redux state
  useEffect(() => {
    if (currentSession && isInterviewActive) {
      // If there's an active interview session, show the interview interface
      setShowInterview(true);
      setShowResumeUpload(false);
      setShowMissingFields(false);
      console.log('Syncing state: showing interview interface');
    } else if (!currentSession) {
      // If no session, show resume upload
      setShowInterview(false);
      setShowResumeUpload(true);
      setShowMissingFields(false);
      console.log('Syncing state: showing resume upload');
    }
  }, [currentSession, isInterviewActive]);

  // Timer effect
  useEffect(() => {
    if (timerActive && timeRemaining > 0) {
      timerRef.current = setInterval(() => {
        console.log('⏰ Timer tick, remaining:', timeRemaining - 1);
        dispatch(tick());
      }, 1000);
    } else {
      console.log('⏰ Timer stopped or expired:', { timerActive, timeRemaining });
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [timerActive, timeRemaining, dispatch]);

  // Handle session restoration (when resumed from dashboard)
  useEffect(() => {
    if (currentSession && isInterviewActive && !timerActive && currentSession.status === 'in-progress') {
      console.log('=== Session Restored from Dashboard ===', {
        sessionId: currentSession.id,
        candidateId: currentSession.candidateId,
        currentQuestionIndex: currentSession.currentQuestionIndex,
        questionsLength: currentSession.questions?.length
      });

      const currentQuestion = InterviewManager.getCurrentQuestion(currentSession);
      if (currentQuestion) {
        console.log('Starting timer for restored session, question:', currentQuestion);
        // Start timer for the current question
        dispatch(startTimer(currentQuestion.timeLimit));
        
        // If there's no chat history or we need to show the current question
        if (currentSession.chatHistory.length === 0 || 
            !currentSession.chatHistory.some(msg => 
              msg.metadata?.questionId === currentQuestion.id && msg.type === 'bot'
            )) {
          // Add the current question to chat if it's not already there
          const questionMessage = InterviewManager.createChatMessage(
            'bot',
            `Question ${currentSession.currentQuestionIndex + 1} (${currentQuestion.difficulty.toUpperCase()}): ${currentQuestion.question}`,
            {
              isQuestion: true,
              questionId: currentQuestion.id,
            }
          );
          dispatch(addChatMessage(questionMessage));
        }
      }
    }
  }, [currentSession?.id, isInterviewActive, timerActive, dispatch]);

  const handleResumeUpload = async (file: File) => {
    dispatch(setResumeUploading(true));
    dispatch(clearError());

    try {
      const data = await ResumeParser.parseResume(file);
      console.log('Parsed resume data:', data);
      setResumeData(data);
      
      const validation = ResumeParser.validateResumeData(data);
      console.log('Validation result:', validation);
      
      if (validation.isValid) {
        // All required fields are present, create candidate and start interview
        console.log('Starting interview automatically with data:', { name: data.name, email: data.email, phone: data.phone });
        createCandidateAndStartInterview(data.name!, data.email!, data.phone!, file, data.text);
      } else {
        // Some fields are missing, show form to collect them
        console.log('Fields missing, showing form:', validation.missingFields);
        setMissingFields(validation.missingFields);
        form.setFieldsValue({
          name: data.name || '',
          email: data.email || '',
          phone: data.phone || '',
        });
        setShowResumeUpload(false);
        setShowMissingFields(true);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to parse resume';
      dispatch(setError(errorMessage));
      message.error(errorMessage);
    } finally {
      dispatch(setResumeUploading(false));
    }

    return false; // Prevent default upload behavior
  };

  const handleMissingFieldsSubmit = (values: any) => {
    if (resumeData) {
      createCandidateAndStartInterview(
        values.name,
        values.email,
        values.phone,
        undefined,
        resumeData.text
      );
    }
  };

  const createCandidateAndStartInterview = (
    name: string,
    email: string,
    phone: string,
    resumeFile?: File,
    resumeText?: string
  ) => {
    console.log('Creating candidate and starting interview with:', { name, email, phone });
    
    // Create candidate
    const candidate = InterviewManager.createCandidate(name, email, phone, resumeFile, resumeText);
    dispatch(addCandidate(candidate));
    console.log('Candidate created:', candidate);

    // Create interview session
    const session = InterviewManager.createInterviewSession(candidate.id);
    dispatch(startInterview(session));
    console.log('Interview session started:', session);

    // Update candidate status to 'in-progress' and save initial interview data
    dispatch(updateCandidate({ 
      id: candidate.id, 
      status: 'in-progress',
      interview: session, // Save interview session data
    }));
    console.log('Candidate status updated to in-progress with interview data');

    // Add welcome message
    const welcomeMessage = InterviewManager.createChatMessage(
      'bot',
      `Hello ${name}! Welcome to your full-stack developer interview. You'll be asked 6 questions: 2 easy (20s each), 2 medium (60s each), and 2 hard (120s each). Good luck!`
    );
    dispatch(addChatMessage(welcomeMessage));

    // Show first question
    const firstQuestion = session.questions[0];
    const questionMessage = InterviewManager.createChatMessage(
      'bot',
      `Question 1 (${firstQuestion.difficulty.toUpperCase()}): ${firstQuestion.question}`,
      {
        isQuestion: true,
        questionId: firstQuestion.id,
      }
    );
    dispatch(addChatMessage(questionMessage));

    // Start timer for first question
    dispatch(startTimer(firstQuestion.timeLimit));

    setShowMissingFields(false);
    setShowInterview(true);
    message.success('Interview started! Answer the questions within the time limit.');
  };

  const handleSubmitAnswer = useCallback(async () => {
    console.log('=== handleSubmitAnswer called ===', {
      hasSession: !!currentSession,
      sessionStatus: currentSession?.status,
      currentAnswer,
      timeRemaining,
      timerActive
    });
    
    if (!currentSession || !currentSession.status || currentSession.status !== 'in-progress') {
      console.log('Submit answer blocked - invalid session state:', { 
        hasSession: !!currentSession, 
        status: currentSession?.status
      });
      return;
    }

    const currentQuestion = InterviewManager.getCurrentQuestion(currentSession);
    if (!currentQuestion) {
      console.log('No current question found, cannot submit');
      return;
    }

    // Reset auto-submit tracking since user manually submitted
    autoSubmittedRef.current = currentQuestion.id;

    // Handle different answer scenarios
    const rawAnswer = currentAnswer.trim();
    let answerToSubmit: string;
    let isTimeExpired = timeRemaining === 0;
    
    if (rawAnswer.length === 0) {
      // No answer provided
      answerToSubmit = isTimeExpired ? '(No answer provided - time expired)' : '(No answer provided)';
    } else if (isTimeExpired && rawAnswer.length < 10) {
      // Very short partial answer due to timeout
      answerToSubmit = `${rawAnswer} (incomplete - time expired)`;
    } else {
      // Complete answer or substantial partial answer
      answerToSubmit = rawAnswer;
    }
    
    console.log('Submitting answer for question:', currentSession.currentQuestionIndex + 1, {
      originalLength: currentAnswer.length,
      trimmedLength: rawAnswer.length,
      isTimeExpired,
      answerType: rawAnswer.length === 0 ? 'no-answer' : rawAnswer.length < 10 ? 'partial' : 'complete'
    });
    const timeSpent = totalTime - timeRemaining;
    
    // Add user's answer to chat
    const answerMessage = InterviewManager.createChatMessage('user', answerToSubmit);
    dispatch(addChatMessage(answerMessage));

    // Update current question with answer
    dispatch(updateCurrentQuestion({
      questionIndex: currentSession.currentQuestionIndex,
      answer: answerToSubmit,
      timeSpent,
    }));

    // Intelligent AI evaluation of the answer
    let finalScore = 0;
    try {
      console.log('🤖 Starting intelligent evaluation for answer:', answerToSubmit);
      
      // Get the active candidate for resume context
      const activeCandidate = candidates.find(c => c.id === currentSession.candidateId);
      
      const evaluation = await aiService.evaluateAnswerIntelligently(
        currentQuestion.question,
        answerToSubmit,
        currentQuestion.difficulty,
        activeCandidate?.resumeText
      );

      // Convert 0-100 score to 0-10 scale for compatibility
      finalScore = Math.round((evaluation.score / 100) * 10);
      
      console.log('🤖 AI Evaluation complete:', {
        originalScore: evaluation.score,
        normalizedScore: finalScore,
        feedback: evaluation.feedback
      });

    } catch (error) {
      console.error('❌ AI evaluation failed, using fallback scoring:', error);
      // Fallback to basic scoring if AI fails
      finalScore = AIService.scoreAnswer(currentQuestion, answerToSubmit);
    }

    // Update question with score
    dispatch(updateCurrentQuestion({
      questionIndex: currentSession.currentQuestionIndex,
      score: finalScore,
    }));

    // Stop current timer
    dispatch(stopTimer());

    // Check if this was the last question
    if (currentSession.currentQuestionIndex >= currentSession.questions.length - 1) {
      // Interview completed
      const updatedQuestions = [...currentSession.questions];
      updatedQuestions[currentSession.currentQuestionIndex] = {
        ...currentQuestion,
        answer: answerToSubmit,
        score: finalScore, // Use the score from AI evaluation or fallback
        timeSpent,
      };
      
      const totalScore = AIService.calculateTotalScore(updatedQuestions);
      const summary = AIService.generateCandidateSummary({
        ...candidates.find(c => c.id === currentSession.candidateId)!,
        interview: { ...currentSession, questions: updatedQuestions, totalScore },
      });

      dispatch(updateSessionScore(totalScore));
      dispatch(completeInterview());
      
      // Create complete interview session with all data
      const completedInterviewSession = {
        ...currentSession,
        questions: updatedQuestions,
        totalScore,
        status: 'completed' as const,
        endTime: new Date().toISOString(),
      };
      
      // Update candidate with final results AND interview data
      dispatch(updateCandidate({
        id: currentSession.candidateId,
        status: 'completed',
        score: totalScore,
        summary,
        completedAt: new Date().toISOString(),
        interview: completedInterviewSession, // This was missing!
      }));

      console.log('Interview completed with full data:', {
        candidateId: currentSession.candidateId,
        totalScore,
        summary,
        interviewData: completedInterviewSession
      });

      const completionMessage = InterviewManager.createChatMessage(
        'bot',
        `Interview completed! Your final score is ${totalScore}%. ${summary}`
      );
      dispatch(addChatMessage(completionMessage));

      message.success(`Interview completed! Final score: ${totalScore}%`);
    } else {
      // Move to next question
      dispatch(moveToNextQuestion());
      
      // Update candidate with current progress
      const updatedSession = {
        ...currentSession,
        currentQuestionIndex: currentSession.currentQuestionIndex + 1,
      };
      
      dispatch(updateCandidate({
        id: currentSession.candidateId,
        interview: updatedSession, // Save progress
      }));
      
      const nextQuestion = currentSession.questions[currentSession.currentQuestionIndex + 1];
      
      const questionMessage = InterviewManager.createChatMessage(
        'bot',
        `Question ${currentSession.currentQuestionIndex + 2} (${nextQuestion.difficulty.toUpperCase()}): ${nextQuestion.question}`,
        {
          isQuestion: true,
          questionId: nextQuestion.id,
        }
      );
      dispatch(addChatMessage(questionMessage));

      // Start timer for next question
      dispatch(startTimer(nextQuestion.timeLimit));
    }

    setCurrentAnswer('');
  }, [currentSession, currentAnswer, totalTime, timeRemaining, dispatch, candidates, aiService]);

  // Auto-submit when timer reaches 0
  useEffect(() => {
    const currentQuestionId = currentSession?.questions?.[currentSession.currentQuestionIndex]?.id;
    
    console.log('Auto-submit effect check:', {
      timerActive,
      timeRemaining,
      currentSessionStatus: currentSession?.status,
      currentAnswer: currentAnswer.trim(),
      hasPartialAnswer: currentAnswer.trim().length > 0,
      currentQuestionId,
      alreadyAutoSubmitted: autoSubmittedRef.current
    });
    
    // Check if timer just expired and we haven't auto-submitted this question yet
    if (timeRemaining === 0 && 
        currentSession && 
        currentSession.status === 'in-progress' &&
        currentQuestionId &&
        autoSubmittedRef.current !== currentQuestionId) {
      
      const partialAnswer = currentAnswer.trim();
      console.log('⏰ TIMER EXPIRED - Auto-submitting answer:', {
        hasAnswer: partialAnswer.length > 0,
        answerLength: partialAnswer.length,
        preview: partialAnswer.substring(0, 50) + (partialAnswer.length > 50 ? '...' : ''),
        questionId: currentQuestionId
      });
      
      // Mark this question as auto-submitted to prevent double submission
      autoSubmittedRef.current = currentQuestionId;
      
      // Immediate auto-submit when timer expires
      handleSubmitAnswer();
    }
  }, [timeRemaining, currentSession?.status, currentSession?.currentQuestionIndex, currentAnswer, handleSubmitAnswer]);

  // Reset auto-submit tracking when moving to next question
  useEffect(() => {
    const currentQuestionId = currentSession?.questions?.[currentSession.currentQuestionIndex]?.id;
    if (currentQuestionId && autoSubmittedRef.current !== currentQuestionId) {
      autoSubmittedRef.current = null; // Reset for new question
    }
  }, [currentSession?.currentQuestionIndex]);

  const handlePauseResume = () => {
    if (isInterviewActive && currentSession) {
      dispatch(pauseInterview());
      dispatch(stopTimer());
      
      // Save current interview progress when pausing
      const pausedInterviewSession = {
        ...currentSession,
        status: 'paused' as const,
      };
      
      // Update candidate status to paused with current interview data
      dispatch(updateCandidate({ 
        id: currentSession.candidateId, 
        status: 'paused',
        interview: pausedInterviewSession, // Save progress
      }));
      
      message.info('Interview paused');
      console.log('Interview paused, candidate status and data updated');
    } else if (currentSession) {
      dispatch(resumeInterview());
      
      // Update candidate status back to in-progress
      dispatch(updateCandidate({ 
        id: currentSession.candidateId, 
        status: 'in-progress' 
      }));
      
      if (currentSession) {
        const currentQuestion = InterviewManager.getCurrentQuestion(currentSession);
        if (currentQuestion) {
          dispatch(startTimer(timeRemaining || currentQuestion.timeLimit));
        }
      }
      message.info('Interview resumed');
      console.log('Interview resumed, candidate status updated to in-progress');
    }
  };

  const renderResumeUpload = () => (
    <Card title="Upload Your Resume" style={{ maxWidth: 600, margin: '0 auto' }}>
      <Spin spinning={isResumeUploading}>
        <Dragger
          beforeUpload={handleResumeUpload}
          accept=".pdf,.docx"
          multiple={false}
          showUploadList={false}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined />
          </p>
          <p className="ant-upload-text">Click or drag file to this area to upload</p>
          <p className="ant-upload-hint">
            Support for PDF and DOCX files only. We'll extract your contact information automatically.
          </p>
        </Dragger>
      </Spin>
      {error && <Text type="danger" style={{ display: 'block', marginTop: 16, textAlign: 'center' }}>{error}</Text>}
    </Card>
  );

  const renderMissingFields = () => (
    <Card title="Complete Your Information" style={{ maxWidth: 600, margin: '0 auto' }}>
      <Paragraph>
        We couldn't extract all required information from your resume. Please provide the missing details:
      </Paragraph>
      <Form form={form} onFinish={handleMissingFieldsSubmit} layout="vertical">
        {missingFields.includes('name') && (
          <Form.Item
            label="Full Name"
            name="name"
            rules={[{ required: true, message: 'Please input your name!' }]}
          >
            <Input placeholder="Enter your full name" />
          </Form.Item>
        )}
        {missingFields.includes('email') && (
          <Form.Item
            label="Email"
            name="email"
            rules={[
              { required: true, message: 'Please input your email!' },
              { type: 'email', message: 'Please enter a valid email!' },
            ]}
          >
            <Input placeholder="Enter your email address" />
          </Form.Item>
        )}
        {missingFields.includes('phone') && (
          <Form.Item
            label="Phone Number"
            name="phone"
            rules={[{ required: true, message: 'Please input your phone number!' }]}
          >
            <Input placeholder="Enter your phone number" />
          </Form.Item>
        )}
        <Form.Item>
          <Button type="primary" htmlType="submit" block>
            Start Interview
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );

  const renderInterview = () => {
    if (!currentSession) return null;

    const progress = InterviewManager.getInterviewProgress(currentSession);
    const currentQuestion = InterviewManager.getCurrentQuestion(currentSession);
    const isCompleted = InterviewManager.isInterviewComplete(currentSession);

    return (
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card title="Interview Chat" style={{ height: '600px' }}>
            <div style={{ height: '450px', overflowY: 'auto', marginBottom: '16px' }}>
              {currentSession.chatHistory.map((message) => (
                <div
                  key={message.id}
                  style={{
                    marginBottom: '12px',
                    textAlign: message.type === 'user' ? 'right' : 'left',
                  }}
                >
                  <div
                    style={{
                      display: 'inline-block',
                      maxWidth: '80%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      backgroundColor: message.type === 'user' ? '#1890ff' : '#f0f0f0',
                      color: message.type === 'user' ? 'white' : 'black',
                    }}
                  >
                    <Text style={{ color: 'inherit' }}>{message.content}</Text>
                  </div>
                  <div style={{ fontSize: '12px', color: '#999', marginTop: '4px' }}>
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))}
            </div>
            
            {!isCompleted && currentQuestion && (
              <div>
                <TextArea
                  value={currentAnswer}
                  onChange={(e) => setCurrentAnswer(e.target.value)}
                  placeholder="Type your answer here..."
                  rows={3}
                  style={{ marginBottom: '8px' }}
                />
                <Space>
                  <Button
                    type="primary"
                    icon={<SendOutlined />}
                    onClick={handleSubmitAnswer}
                    disabled={!currentAnswer.trim() || !isInterviewActive}
                  >
                    Submit Answer
                  </Button>
                  <Button
                    icon={isInterviewActive ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
                    onClick={handlePauseResume}
                  >
                    {isInterviewActive ? 'Pause' : 'Resume'}
                  </Button>
                </Space>
              </div>
            )}
          </Card>
        </Col>
        
        <Col xs={24} lg={8}>
          <Space direction="vertical" style={{ width: '100%' }} size="middle">
            <Card title="Progress">
              <Progress
                percent={progress.percentage}
                format={() => `${progress.completed}/${progress.total}`}
              />
              <Text type="secondary">Questions Completed</Text>
            </Card>

            {!isCompleted && currentQuestion && (
              <Card
                title={
                  <Space>
                    <ClockCircleOutlined />
                    Timer
                  </Space>
                }
              >
                <div style={{ textAlign: 'center' }}>
                  <Title level={2} style={{ margin: 0, color: TimerUtils.getTimerColor(timeRemaining, totalTime) }}>
                    {TimerUtils.formatTime(timeRemaining)}
                  </Title>
                  <Tag color={currentQuestion.difficulty === 'easy' ? 'green' : currentQuestion.difficulty === 'medium' ? 'orange' : 'red'}>
                    {currentQuestion.difficulty.toUpperCase()}
                  </Tag>
                </div>
              </Card>
            )}

            <Card title="Current Question">
              {currentQuestion ? (
                <div>
                  <Text strong>Question {currentSession.currentQuestionIndex + 1}:</Text>
                  <Paragraph style={{ marginTop: '8px' }}>
                    {currentQuestion.question}
                  </Paragraph>
                  <Text type="secondary">
                    Time Limit: {currentQuestion.timeLimit} seconds
                  </Text>
                </div>
              ) : (
                <Text type="success">Interview Completed!</Text>
              )}
            </Card>
          </Space>
        </Col>
      </Row>
    );
  };

  if (showResumeUpload) {
    return renderResumeUpload();
  }

  if (showMissingFields) {
    return renderMissingFields();
  }

  if (showInterview) {
    return renderInterview();
  }

  return null;
};

export default IntervieweeTab;