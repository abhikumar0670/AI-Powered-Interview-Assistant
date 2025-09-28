import React from 'react';
import { Modal, Button, Typography, Space, Card, Progress, Tag } from 'antd';
import { PlayCircleOutlined, DeleteOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { resumeInterview, clearCurrentSession } from '../store/slices/interviewSlice';
import { updateCandidate } from '../store/slices/candidatesSlice';
import { startTimer } from '../store/slices/timerSlice';
import { setActiveTab } from '../store/slices/uiSlice';
import { InterviewManager } from '../utils/interviewManager';
import { TimerUtils } from '../utils/timerUtils';

const { Title, Text, Paragraph } = Typography;

interface WelcomeBackModalProps {
  visible: boolean;
  onClose: () => void;
}

const WelcomeBackModal: React.FC<WelcomeBackModalProps> = ({ visible, onClose }) => {
  const dispatch = useAppDispatch();
  const currentSession = useAppSelector(state => state.interview?.currentSession);
  const candidates = useAppSelector(state => state.candidates?.candidates || []);

  if (!currentSession) {
    return null;
  }

  const candidate = candidates.find((c: any) => c.id === currentSession.candidateId);
  const progress = InterviewManager.getInterviewProgress(currentSession);
  const currentQuestion = InterviewManager.getCurrentQuestion(currentSession);
  const timeSpent = InterviewManager.getTimeSpentTotal(currentSession);

  const handleResume = () => {
    if (currentSession) {
      dispatch(resumeInterview());
      
      // Update candidate status to in-progress
      dispatch(updateCandidate({ 
        id: currentSession.candidateId, 
        status: 'in-progress' 
      }));
      
      // Restart timer for current question
      const currentQuestion = InterviewManager.getCurrentQuestion(currentSession);
      if (currentQuestion) {
        // Calculate remaining time based on time already spent
        const timeSpent = currentQuestion.timeSpent || 0;
        const remainingTime = Math.max(0, currentQuestion.timeLimit - timeSpent);
        dispatch(startTimer(remainingTime));
      }
      
      dispatch(setActiveTab('interviewee'));
      onClose();
      console.log('Interview resumed from welcome back modal');
    }
  };

  const handleStartOver = () => {
    if (currentSession) {
      // Update candidate status back to pending when starting over
      dispatch(updateCandidate({ 
        id: currentSession.candidateId, 
        status: 'pending' 
      }));
    }
    
    dispatch(clearCurrentSession());
    dispatch(setActiveTab('interviewee'));
    onClose();
    console.log('Interview started over, session cleared');
  };

  return (
    <Modal
      open={visible}
      onCancel={onClose}
      footer={null}
      width={600}
      centered
      closable={false}
      maskClosable={false}
    >
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <Title level={2}>Welcome Back!</Title>
        <Paragraph>
          You have an unfinished interview session. Would you like to continue where you left off?
        </Paragraph>
      </div>

      <Card style={{ marginBottom: 24 }}>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div>
            <Text strong>Candidate:</Text> {candidate?.name || 'Unknown'}
          </div>
          <div>
            <Text strong>Progress:</Text>
            <Progress
              percent={progress.percentage}
              format={() => `${progress.completed}/${progress.total} questions`}
              style={{ marginLeft: 16 }}
            />
          </div>
          {currentQuestion && (
            <div>
              <Text strong>Current Question:</Text>
              <div style={{ marginTop: 8, padding: 12, backgroundColor: '#f5f5f5', borderRadius: 4 }}>
                <Tag color={currentQuestion.difficulty === 'easy' ? 'green' : currentQuestion.difficulty === 'medium' ? 'orange' : 'red'}>
                  {currentQuestion.difficulty.toUpperCase()}
                </Tag>
                <Text>{currentQuestion.question}</Text>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Text>
              <ClockCircleOutlined /> Time Spent: {TimerUtils.formatTime(timeSpent)}
            </Text>
            <Text type="secondary">
              Session Started: {new Date(currentSession.startTime).toLocaleString()}
            </Text>
          </div>
        </Space>
      </Card>

      <div style={{ textAlign: 'center' }}>
        <Space size="large">
          <Button
            type="primary"
            size="large"
            icon={<PlayCircleOutlined />}
            onClick={handleResume}
          >
            Resume Interview
          </Button>
          <Button
            size="large"
            icon={<DeleteOutlined />}
            onClick={handleStartOver}
            danger
          >
            Start Over
          </Button>
        </Space>
      </div>
    </Modal>
  );
};

export default WelcomeBackModal;