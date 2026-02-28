import { useEffect, useState } from 'react';
import { fetchHello } from './config/api';
import HomePage from './features/home/HomePage';
import LoteriaPage from './features/loteria/LoteriaPage';
import CoLearningPage from './features/co-learning/CoLearningPage';

function getPath() {
  return window.location.pathname || '/';
}

function navigate(path, setPath) {
  if (window.location.pathname !== path) {
    window.history.pushState({}, '', path);
  }
  setPath(path);
}

function App() {
  const [path, setPath] = useState(getPath);
  const [apiStatus, setApiStatus] = useState('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadHello = async () => {
      setApiStatus('loading');
      try {
        const data = await fetchHello();
        setMessage(data.message || 'Connected to API.');
        setApiStatus('success');
      } catch (error) {
        setApiStatus('error');
        setMessage(error.message || 'Could not connect to API.');
      }
    };

    loadHello();
  }, []);

  useEffect(() => {
    const onPopState = () => setPath(getPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const goHome = () => navigate('/', setPath);
  const goToLesson = () => navigate('/co-learning', setPath);
  const goToLoteria = () => navigate('/loteria', setPath);

  if (path === '/co-learning') {
    return <CoLearningPage onBackHome={goHome} />;
  }

  if (path === '/loteria') {
    return <LoteriaPage onBackHome={goHome} />;
  }

  return (
    <HomePage
      apiStatus={apiStatus}
      message={message}
      onOpenLoteria={goToLoteria}
      onOpenCoLearning={goToLesson}
    />
  );
}

export default App;
