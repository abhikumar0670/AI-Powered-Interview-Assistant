import { useEffect } from 'react';
import { Tabs, Layout, message } from 'antd';
import { UserOutlined, TeamOutlined } from '@ant-design/icons';
import { useAppDispatch } from './store/hooks';
import { selectUI, selectInterview } from './store/hooks';
import { useSelector } from 'react-redux';
import { setActiveTab, setShowWelcomeBack } from './store/slices/uiSlice';
import IntervieweeTab from './components/IntervieweeTab';
import InterviewerTab from './components/InterviewerTab';
import WelcomeBackModal from './components/WelcomeBackModal';
import './App.css';

const { Content } = Layout;

function App() {
  const dispatch = useAppDispatch();
  const { activeTab, showWelcomeBack } = useSelector(selectUI);
  const { currentSession } = useSelector(selectInterview);

  useEffect(() => {
    // Only show welcome back modal for truly paused sessions on app load, not during active interviews
    if (currentSession && 
        currentSession.status === 'paused' && 
        !showWelcomeBack) { // Don't show again if it's already visible
      console.log('Showing welcome back modal for paused session:', currentSession.candidateId);
      dispatch(setShowWelcomeBack(true));
    } else if (!currentSession) {
      // Hide modal if no session exists
      dispatch(setShowWelcomeBack(false));
    }
  }, [currentSession?.status, currentSession?.id, dispatch, showWelcomeBack]);

  const handleTabChange = (key: string) => {
    dispatch(setActiveTab(key as 'interviewee' | 'interviewer'));
    message.destroy(); // Clear any existing messages when switching tabs
  };

  const tabItems = [
    {
      key: 'interviewee',
      label: (
        <span>
          <UserOutlined />
          Interviewee
        </span>
      ),
      children: <IntervieweeTab />,
    },
    {
      key: 'interviewer',
      label: (
        <span>
          <TeamOutlined />
          Interviewer Dashboard
        </span>
      ),
      children: <InterviewerTab />,
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Content style={{ padding: '24px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h1 style={{ textAlign: 'center', marginBottom: '32px', color: '#1890ff' }}>
            AI-Powered Interview Assistant
          </h1>
          
          <Tabs
            activeKey={activeTab}
            onChange={handleTabChange}
            items={tabItems}
            size="large"
            style={{ backgroundColor: 'white', borderRadius: '8px', padding: '16px' }}
          />
        </div>
      </Content>
      
      <WelcomeBackModal 
        visible={showWelcomeBack}
        onClose={() => dispatch(setShowWelcomeBack(false))}
      />
    </Layout>
  );
}

export default App;
