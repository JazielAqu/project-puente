import { useEffect, useState } from 'react';
import { fetchHello } from './config/api';
import HomePage from './features/home/HomePage';
import LoteriaPage from './features/loteria/LoteriaPage';
import CoLearningPage from './features/co-learning/CoLearningPage';
import StartGameLobbyPage from './features/start-game-lobby/StartGameLobbyPage';
import JoinGameCodePage from './features/join-game-code/JoinGameCodePage';
import JoinedGameLobbyPage from './features/join-game-code/JoinedGameLobbyPage';

function getPath() {
  return window.location.pathname || '/';
}

function navigate(path, setPath) {
  const currentPath = `${window.location.pathname}${window.location.search}`;
  if (currentPath !== path) {
    window.history.pushState({}, '', path);
  }
  setPath(window.location.pathname || '/');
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
  const goToLobby = (gameType) => navigate(`/start-game-lobby/${gameType}`, setPath);
  const goToJoinCode = () => navigate('/join-game-code', setPath);
  const goToGameScreen = ({ gameType, roomId = '', role = '', userId = '' }) => {
    const basePath = gameType === 'co-learning' ? '/co-learning' : '/loteria';
    const params = new URLSearchParams();

    if (roomId) params.set('roomId', roomId);
    if (role) params.set('role', role);
    if (userId) params.set('userId', userId);

    const query = params.toString();
    navigate(query ? `${basePath}?${query}` : basePath, setPath);
  };
  const goToJoinedLobbyWithUser = ({ gameType, gameCode, roomId, joinedUserId }) => {
    const params = new URLSearchParams();
    params.set('roomId', roomId || '');
    if (joinedUserId) params.set('userId', joinedUserId);
    navigate(`/join-game-lobby/${gameType}/${gameCode}?${params.toString()}`, setPath);
  };

  if (path === '/co-learning') {
    const params = new URLSearchParams(window.location.search);
    return (
      <CoLearningPage
        roomId={params.get('roomId') || ''}
        role={params.get('role') || 'host'}
        userId={params.get('userId') || ''}
        onBackHome={goHome}
      />
    );
  }

  if (path === '/loteria') {
    return <LoteriaPage onBackHome={goHome} />;
  }

  if (path.startsWith('/start-game-lobby/')) {
    const gameType = path.replace('/start-game-lobby/', '');
    return (
      <StartGameLobbyPage
        gameType={gameType}
        onBackHome={goHome}
        onEnterGame={goToGameScreen}
      />
    );
  }

  if (path === '/join-game-code') {
    return <JoinGameCodePage onBackHome={goHome} onJoinSuccess={goToJoinedLobbyWithUser} />;
  }

  if (path.startsWith('/join-game-lobby/')) {
    const url = new URL(window.location.href);
    const routeParts = url.pathname.replace('/join-game-lobby/', '').split('/');
    const gameType = routeParts[0] || 'loteria';
    const gameCode = routeParts[1] || '';
    const roomId = url.searchParams.get('roomId') || '';
    const userId = url.searchParams.get('userId') || '';

    return (
      <JoinedGameLobbyPage
        gameType={gameType}
        gameCode={gameCode}
        roomId={roomId}
        userId={userId}
        onBackHome={goHome}
        onEnterGame={goToGameScreen}
      />
    );
  }

  return (
    <HomePage
      apiStatus={apiStatus}
      message={message}
      onOpenLoteria={() => goToLobby('loteria')}
      onOpenCoLearning={() => goToLobby('co-learning')}
      onOpenJoinCode={goToJoinCode}
    />
  );
}

export default App;
