import React, { useState } from 'react';
import {
  Card,
  Table,
  Button,
  Input,
  Select,
  Space,
  Typography,
  Tag,
  Modal,
  Row,
  Col,
  Timeline,
  Statistic,
  Empty,
} from 'antd';
import {
  EyeOutlined,
  SearchOutlined,
  PlayCircleOutlined,
  SortAscendingOutlined,
  SortDescendingOutlined,
  TrophyOutlined,
  ClockCircleOutlined,
  MessageOutlined,
} from '@ant-design/icons';
import { useAppSelector, useAppDispatch } from '../store/hooks';
import { resumeInterview, restoreInterviewSession, startInterview } from '../store/slices/interviewSlice';
import { setActiveTab } from '../store/slices/uiSlice';
import { updateCandidate } from '../store/slices/candidatesSlice';
import { TimerUtils } from '../utils/timerUtils';
import { AIService } from '../services/aiService';
import type { Candidate, ChatMessage } from '../types';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

const InterviewerTab: React.FC = () => {
  const candidates = useAppSelector(state => state.candidates?.candidates || []);
  const currentSession = useAppSelector(state => state.interview?.currentSession);
  const dispatch = useAppDispatch();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'name' | 'score' | 'createdAt'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  // Handle resume/continue interview
  const handleResumeInterview = (candidate: Candidate) => {
    console.log('=== Resume Interview Clicked ===', {
      candidateId: candidate.id,
      candidateName: candidate.name,
      candidateStatus: candidate.status,
      hasInterview: !!candidate.interview,
      currentSessionId: currentSession?.id,
      currentSessionCandidateId: currentSession?.candidateId
    });
    
    if (currentSession && currentSession.candidateId === candidate.id) {
      console.log('Resuming existing current session');
      // Resume the current session
      dispatch(resumeInterview());
      // Update candidate status to in-progress
      dispatch(updateCandidate({
        ...candidate,
        status: 'in-progress'
      }));
      dispatch(setActiveTab('interviewee'));
    } else if (candidate.interview && (candidate.status === 'paused' || candidate.status === 'in-progress')) {
      console.log('Restoring session from candidate data:', candidate.interview);
      // Restore the session from candidate's interview data
      dispatch(restoreInterviewSession({
        candidateId: candidate.id,
        interview: candidate.interview
      }));
      // Update candidate status to in-progress
      dispatch(updateCandidate({
        ...candidate,
        status: 'in-progress'
      }));
      dispatch(setActiveTab('interviewee'));
    } else {
      console.error('Cannot resume interview - missing interview data or invalid status', {
        hasInterview: !!candidate.interview,
        status: candidate.status
      });
    }
  };

  // Handle start interview for pending candidates
  const handleStartInterview = (candidate: Candidate) => {
    // Generate questions for the interview
    const questions = AIService.generateInterviewQuestions();
    
    // Create a new interview session
    const newSession = {
      id: `interview-${candidate.id}-${Date.now()}`,
      candidateId: candidate.id,
      questions,
      chatHistory: [],
      currentQuestionIndex: 0,
      status: 'in-progress' as const,
      startTime: new Date().toISOString(),
      totalScore: 0,
    };

    // Start the interview session
    dispatch(startInterview(newSession));
    dispatch(setActiveTab('interviewee'));
  };

  // Filter and sort candidates
  const filteredAndSortedCandidates = candidates
    .filter(candidate => 
      candidate.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      candidate.email.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      let aValue: any, bValue: any;
      
      switch (sortBy) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'score':
          aValue = a.score || 0;
          bValue = b.score || 0;
          break;
        case 'createdAt':
        default:
          aValue = new Date(a.createdAt).getTime();
          bValue = new Date(b.createdAt).getTime();
          break;
      }
      
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

  const getStatusColor = (status: Candidate['status']) => {
    switch (status) {
      case 'completed':
        return 'green';
      case 'in-progress':
        return 'blue';
      case 'paused':
        return 'orange';
      case 'pending':
      default:
        return 'gray';
    }
  };

  const getScoreColor = (score?: number) => {
    if (!score) return '#999';
    if (score >= 80) return '#52c41a';
    if (score >= 60) return '#faad14';
    if (score >= 40) return '#fa8c16';
    return '#f5222d';
  };

  const columns = [
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      render: (text: string) => <Text strong>{text}</Text>,
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
    },
    {
      title: 'Phone',
      dataIndex: 'phone',
      key: 'phone',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: Candidate['status']) => (
        <Tag color={getStatusColor(status)}>
          {status.toUpperCase()}
        </Tag>
      ),
    },
    {
      title: 'Score',
      dataIndex: 'score',
      key: 'score',
      render: (score?: number) => (
        score !== undefined ? (
          <Text style={{ color: getScoreColor(score), fontWeight: 'bold' }}>
            {score}%
          </Text>
        ) : (
          <Text type="secondary">-</Text>
        )
      ),
      sorter: true,
    },
    {
      title: 'Date',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => new Date(date).toLocaleDateString(),
      sorter: true,
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, candidate: Candidate) => (
        <Space>
          <Button
            icon={<EyeOutlined />}
            onClick={() => {
              setSelectedCandidate(candidate);
              setDetailModalVisible(true);
            }}
            disabled={candidate.status === 'pending'}
            size="small"
          >
            View Details
          </Button>
          {candidate.status === 'pending' && (
            <Button
              type="primary"
              icon={<PlayCircleOutlined />}
              onClick={() => handleStartInterview(candidate)}
              size="small"
              style={{ backgroundColor: '#1890ff', borderColor: '#1890ff' }}
            >
              Start Interview
            </Button>
          )}
          {candidate.status === 'paused' && (
            <Button
              type="primary"
              icon={<PlayCircleOutlined />}
              onClick={() => handleResumeInterview(candidate)}
              size="small"
            >
              Resume Interview
            </Button>
          )}
          {candidate.status === 'in-progress' && (
            <Button
              type="primary"
              icon={<PlayCircleOutlined />}
              onClick={() => handleResumeInterview(candidate)}
              size="small"
              style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
            >
              Continue Interview
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const renderCandidateDetail = () => {
    if (!selectedCandidate || !selectedCandidate.interview) {
      return <Empty description="No interview data available" />;
    }

    const { interview } = selectedCandidate;
    const completedQuestions = interview.questions.filter(q => q.answer);
    const totalTimeSpent = interview.questions.reduce((sum, q) => sum + (q.timeSpent || 0), 0);

    return (
      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card title="Candidate Profile">
            <Space direction="vertical" style={{ width: '100%' }}>
              <div>
                <Text strong>Name:</Text>
                <br />
                <Text>{selectedCandidate.name}</Text>
              </div>
              <div>
                <Text strong>Email:</Text>
                <br />
                <Text>{selectedCandidate.email}</Text>
              </div>
              <div>
                <Text strong>Phone:</Text>
                <br />
                <Text>{selectedCandidate.phone}</Text>
              </div>
              <div>
                <Text strong>Interview Date:</Text>
                <br />
                <Text>{new Date(selectedCandidate.createdAt).toLocaleString()}</Text>
              </div>
            </Space>
          </Card>

          <Card title="Interview Statistics" style={{ marginTop: 16 }}>
            <Row gutter={16}>
              <Col span={12}>
                <Statistic
                  title="Final Score"
                  value={selectedCandidate.score || 0}
                  suffix="%"
                  valueStyle={{ color: getScoreColor(selectedCandidate.score) }}
                  prefix={<TrophyOutlined />}
                />
              </Col>
              <Col span={12}>
                <Statistic
                  title="Questions"
                  value={`${completedQuestions.length}/${interview.questions.length}`}
                  prefix={<MessageOutlined />}
                />
              </Col>
              <Col span={24} style={{ marginTop: 16 }}>
                <Statistic
                  title="Total Time"
                  value={TimerUtils.formatTime(totalTimeSpent)}
                  prefix={<ClockCircleOutlined />}
                />
              </Col>
            </Row>
          </Card>
        </Col>

        <Col xs={24} md={16}>
          <Card title="Questions & Answers">
            <Timeline>
              {interview.questions.map((question, index) => (
                <Timeline.Item
                  key={question.id}
                  color={question.answer ? (question.score! >= 7 ? 'green' : question.score! >= 4 ? 'orange' : 'red') : 'gray'}
                >
                  <div>
                    <Title level={5} style={{ marginBottom: 8 }}>
                      Question {index + 1}
                      <Tag
                        color={question.difficulty === 'easy' ? 'green' : question.difficulty === 'medium' ? 'orange' : 'red'}
                        style={{ marginLeft: 8 }}
                      >
                        {question.difficulty.toUpperCase()}
                      </Tag>
                      {question.score !== undefined && (
                        <Tag color="blue" style={{ marginLeft: 4 }}>
                          {question.score}/10
                        </Tag>
                      )}
                    </Title>
                    <Paragraph strong>{question.question}</Paragraph>
                    {question.answer ? (
                      <div>
                        <Text strong>Answer:</Text>
                        <Paragraph style={{ marginTop: 4, padding: 8, backgroundColor: '#f5f5f5', borderRadius: 4 }}>
                          {question.answer}
                        </Paragraph>
                        <Text type="secondary">
                          Time spent: {TimerUtils.formatTime(question.timeSpent || 0)} / {TimerUtils.formatTime(question.timeLimit)}
                        </Text>
                      </div>
                    ) : (
                      <Text type="secondary">Not answered</Text>
                    )}
                  </div>
                </Timeline.Item>
              ))}
            </Timeline>
          </Card>
        </Col>

        <Col xs={24}>
          <Card title="AI Summary">
            <Paragraph>{selectedCandidate.summary || 'No summary available'}</Paragraph>
          </Card>
        </Col>

        <Col xs={24}>
          <Card title="Chat History">
            <div style={{ maxHeight: 300, overflowY: 'auto' }}>
              {interview.chatHistory.map((message: ChatMessage) => (
                <div
                  key={message.id}
                  style={{
                    marginBottom: 12,
                    padding: 8,
                    borderRadius: 4,
                    backgroundColor: message.type === 'user' ? '#e6f7ff' : '#f6ffed',
                    borderLeft: `3px solid ${message.type === 'user' ? '#1890ff' : '#52c41a'}`,
                  }}
                >
                  <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>
                    <Tag size="small" color={message.type === 'user' ? 'blue' : 'green'}>
                      {message.type.toUpperCase()}
                    </Tag>
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </div>
                  <Text>{message.content}</Text>
                </div>
              ))}
            </div>
          </Card>
        </Col>
      </Row>
    );
  };

  return (
    <div>
      <Card>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={8}>
            <Input
              placeholder="Search candidates..."
              prefix={<SearchOutlined />}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Select
              value={sortBy}
              onChange={setSortBy}
              style={{ width: '100%' }}
              placeholder="Sort by"
            >
              <Option value="createdAt">Date Created</Option>
              <Option value="name">Name</Option>
              <Option value="score">Score</Option>
            </Select>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Button
              icon={sortOrder === 'asc' ? <SortAscendingOutlined /> : <SortDescendingOutlined />}
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              style={{ width: '100%' }}
            >
              {sortOrder === 'asc' ? 'Ascending' : 'Descending'}
            </Button>
          </Col>
        </Row>
      </Card>

      <Card title={`Candidates (${filteredAndSortedCandidates.length})`} style={{ marginTop: 16 }}>
        {filteredAndSortedCandidates.length > 0 ? (
          <Table
            columns={columns}
            dataSource={filteredAndSortedCandidates}
            rowKey="id"
            pagination={{
              pageSize: 10,
              showSizeChanger: true,
              showQuickJumper: true,
            }}
          />
        ) : (
          <Empty
            description="No candidates found"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        )}
      </Card>

      <Modal
        title={selectedCandidate ? `${selectedCandidate.name} - Interview Details` : 'Candidate Details'}
        open={detailModalVisible}
        onCancel={() => {
          setDetailModalVisible(false);
          setSelectedCandidate(null);
        }}
        width={1000}
        footer={null}
      >
        {renderCandidateDetail()}
      </Modal>
    </div>
  );
};

export default InterviewerTab;