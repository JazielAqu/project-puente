import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { fetchHello } from './config/api';
import HomePage from './features/home/HomePage';
import LoteriaPage from './features/loteria/LoteriaPage';
import CoLearningPage from './features/co-learning/CoLearningPage';
import StartGameLobbyPage from './features/start-game-lobby/StartGameLobbyPage';
import JoinGameCodePage from './features/join-game-code/JoinGameCodePage';
import JoinedGameLobbyPage from './features/join-game-code/JoinedGameLobbyPage';
import { removeLobby, removePlayerFromLobby } from './features/start-game-lobby/localLobbyStore';
import useStore from './store/globalStore';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
export const socket = io('https://puente-socket-backend.onrender.com', {
  autoConnect: false,
});

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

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

  // global game data
  const gameData = useStore(s => s.gameData);
  const setGameData = useStore(s => s.setGameData)
  const cLSession = useStore(s => s.cLSession)
  const setCLSession = useStore(s => s.setCLSession)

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

    if (socket.connected) {
      socket.disconnect();
    }

    socket.on('connect', () => {
      console.log('connected to server :)');
    });

    socket.on('create', (data) => {
      console.log('msg from server!: ', data);
      setGameData(data);
    });

    socket.on('roomUpdate', (data) => {
      console.log('Server sent updated gameInfo: ', data);
      const current = useStore.getState().gameData;
      setGameData({
        ...(isObject(current) ? current : {}),
        ...(isObject(data) ? data : {}),
      });
    });

    socket.on('sessionUpdate', (data) => {
      setCLSession(data)
    })

    loadHello();

    return () => {
      socket.off('connect');
      socket.off('create');
      socket.off('roomUpdate');
      socket.disconnect();
    };
  }, [setGameData]);

  useEffect(() => {
    const onPopState = () => setPath(getPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const goHome = () => {
    const currentUrl = new URL(window.location.href);
    const pathname = currentUrl.pathname || '/';
    const roomId = currentUrl.searchParams.get('roomId') || gameData?.roomID || '';
    const userId = currentUrl.searchParams.get('userId') || '';
    const role = currentUrl.searchParams.get('role') || '';
    const leavingHostLobby = pathname.startsWith('/start-game-lobby/');
    const leavingParticipantLobby = pathname.startsWith('/join-game-lobby/');

    if (roomId) {
      if (leavingHostLobby || role === 'host' || userId === 'host_local') {
        removeLobby(roomId);
      } else if (leavingParticipantLobby || role === 'participant' || userId) {
        removePlayerFromLobby(roomId, {
          userId,
          displayName: userId,
        });
      }
    }

    if (gameData && gameData.code) {
      socket.emit('exitRoom', gameData.code);
    }
    if (cLSession !== null) {
      setCLSession(null)
    }
    navigate('/', setPath);
  };

  const goToLobby = (gameType) => {
  
    navigate(`/start-game-lobby/${gameType}`, setPath);
  };
  const goToJoinCode = () => navigate('/join-game-code', setPath);

  const goToGameScreen = (input) => {
    if (typeof input === 'string') {
      navigate(input === 'co-learning' ? '/co-learning' : '/loteria', setPath);
      return;
    }

    const { gameType, roomId = '', role = '', userId = '' } = input || {};
    const basePath = gameType === 'co-learning' ? '/co-learning' : '/loteria';
    const params = new URLSearchParams();

    if (roomId) params.set('roomId', roomId);
    if (role) params.set('role', role);
    if (userId) params.set('userId', userId);

    const query = params.toString();
    navigate(query ? `${basePath}?${query}` : basePath, setPath);
  };

  const goToJoinedLobby = () => navigate('/join-game-lobby', setPath);

  const goToJoinedLobbyWithUser = ({ gameType, gameCode, roomId, joinedUserId } = {}) => {
    if (!gameType || !gameCode) {
      goToJoinedLobby();
      return;
    }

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
    const params = new URLSearchParams(window.location.search);
    return (
      <LoteriaPage
        roomId={params.get('roomId') || ''}
        role={params.get('role') || 'host'}
        userId={params.get('userId') || ''}
        onBackHome={goHome}
      />
    );
  }

  if (path.startsWith('/start-game-lobby/')) {
    const gameType = path.replace('/start-game-lobby/', '');
    return <StartGameLobbyPage gameType={gameType} onBackHome={goHome} onEnterGame={goToGameScreen} />;
  }

  if (path === '/join-game-code') {
    return (
      <JoinGameCodePage
        onBackHome={goHome}
        onJoinSuccess={goToJoinedLobbyWithUser}
      />
    );
  }

  if (path === '/join-game-lobby' || path.startsWith('/join-game-lobby/')) {
    const url = new URL(window.location.href);
    const routeParts = url.pathname.replace('/join-game-lobby/', '').split('/');
    const gameType = routeParts[0] || '';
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
      socket={socket}
    />
  );
}

export default App;
