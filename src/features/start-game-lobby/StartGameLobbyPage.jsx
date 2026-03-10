import { useEffect, useMemo, useState } from 'react';
import { createLobby, startLobbyGame } from './services';
import { getLobbyByRoomId } from './localLobbyStore';
import useStore from '../../store/globalStore';
import { socket } from '../../App';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons'

function normalizeGameType(value) {
  const normalized = String(value || '').trim().toLowerCase();
  if (!normalized) return '';
  if (normalized === 'lot' || normalized === 'loteria') return 'loteria';
  if (normalized === 'cl' || normalized === 'co-learning' || normalized === 'co_learning' || normalized === 'colearning') {
    return 'co-learning';
  }
  return '';
}

function normalizePlayers(users) {
  if (!Array.isArray(users)) return [];

  return users.map((user, index) => {
    if (typeof user === 'string') {
      return {
        userId: user || `user_${index + 1}`,
        displayName: user || `Player ${index + 1}`,
      };
    }

    return {
      userId: user?.userId || user?.id || `user_${index + 1}`,
      displayName: user?.displayName || user?.name || `Player ${index + 1}`,
    };
  });
}

function StartGameLobbyPage({ gameType: routeGameType, onBackHome, onEnterGame }) {
  const gameData = useStore((s) => s.gameData);
  const setGameData = useStore((s) => s.setGameData);

  const [localFallbackReady, setLocalFallbackReady] = useState(false);

  const gameType = routeGameType ?? 'loteria';
  const gameDataType = normalizeGameType(gameData?.type);
  const hasMatchingGameData = Boolean(gameData) && (!gameDataType || gameDataType === gameType);
  const roomId = hasMatchingGameData ? gameData?.roomID ?? '' : '';
  const gameCode = String(hasMatchingGameData ? gameData?.code ?? '-----' : '-----');
  const maxPlayers = hasMatchingGameData
    ? gameData?.max ?? (gameType === 'loteria' ? 8 : 2)
    : gameType === 'loteria'
      ? 8
      : 2;
  const users = hasMatchingGameData ? normalizePlayers(gameData?.users) : [];
  const playerCount = users.length;
  const hasEnoughPlayers = playerCount > 1;
  const canStart = hasEnoughPlayers || Boolean(hasMatchingGameData && gameData?.localMode);
  const useLocalLobbySync = Boolean(hasMatchingGameData && gameData?.localMode);

  const [roomName, setRoomName] = useState(`${gameType} Room`);
  const [startState, setStartState] = useState('idle');

  useEffect(() => {
    if (hasMatchingGameData) {
      setLocalFallbackReady(false);
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setLocalFallbackReady(true);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [hasMatchingGameData]);

  useEffect(() => {
    if (!roomId || !useLocalLobbySync) return undefined;

    const syncFromLocalLobby = () => {
      const localLobby = getLobbyByRoomId(roomId);
      if (!localLobby) return;

      const nextUsers = (localLobby.players || []).map((player) => player.displayName);
      const currentUsers = Array.isArray(gameData?.users) ? gameData.users : [];
      const usersChanged = nextUsers.join('|') !== currentUsers.join('|');
      const statusChanged =
        (localLobby.status || 'waiting') !== ((hasMatchingGameData && gameData?.status) || 'waiting');

      if (!usersChanged && !statusChanged && hasMatchingGameData && gameData?.localMode) return;

      setGameData({
        ...(hasMatchingGameData ? gameData : {}),
        type: gameType === 'loteria' ? 'lot' : 'cl',
        roomID: localLobby.roomId,
        code: localLobby.gameCode,
        max: localLobby.maxPlayers,
        users: nextUsers,
        status: localLobby.status || 'waiting',
        localMode: true,
      });
    };

    syncFromLocalLobby();
    const intervalId = window.setInterval(syncFromLocalLobby, 1000);
    window.addEventListener('storage', syncFromLocalLobby);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('storage', syncFromLocalLobby);
    };
  }, [gameData, gameType, hasMatchingGameData, roomId, setGameData, useLocalLobbySync]);

  const startButtonText = useMemo(() => {
    if (startState === 'loading') return 'Starting game...';
    if (!canStart) {
      return `Waiting for more players... (${playerCount}/${maxPlayers})`;
    }

    return `Start Game (${playerCount}/${maxPlayers})`;
  }, [canStart, playerCount, maxPlayers, startState]);

  const onStartGame = async () => {
    if (!canStart || startState === 'loading') return;

    setStartState('loading');
    try {
      // send startGame request
      console.log('sending start game call')
      socket.emit('startGame', gameData.code)

      await startLobbyGame(gameType, roomId);
      setStartState('success');
      if (onEnterGame) {
        window.setTimeout(() => {
          onEnterGame({
            gameType,
            roomId,
            role: 'host',
            userId: 'host_local',
          });
        }, 700);
      }
    } catch (_error) {
      setStartState('error');
    }
  };

  const onRunLocalLobby = async () => {
    const localLobby = await createLobby(gameType);

    setGameData({
      type: gameType === 'loteria' ? 'lot' : 'cl',
      roomID: localLobby.roomId,
      code: localLobby.gameCode,
      max: localLobby.maxPlayers,
      users: localLobby.players.map((player) => player.displayName),
      status: localLobby.status,
      localMode: true,
    });
  };

  const onEnableLocalStart = () => {
    if (!hasMatchingGameData || !gameData) return;

    setGameData({
      ...gameData,
      localMode: true,
    });
  };

  if (!hasMatchingGameData) {
    return (
      <main className="app">
        <section className="card lobby-card">
          <p>Loading lobby...</p>
          {localFallbackReady && (
            <>
              <p className="co-learning-subtle">
                No socket response yet. You can launch a local test lobby.
              </p>
              <button type="button" className="button" onClick={onRunLocalLobby}>
                Run Local Lobby
              </button>
            </>
          )}
        </section>
      </main>
    );
  }

  return (
    <main className="app">
      <button type="button" className="back-button" onClick={onBackHome}>
        <FontAwesomeIcon icon={faArrowLeft} /> Back Home
      </button>
      <section>
        <div className="start-lobby-title-text">
          <h1>Game Lobby</h1>
          <h2 className="lobby-game-type">{gameType}</h2>
          <h3>Share the code with your family!</h3>
        </div>
          <div className="lobby-widgets-container">
            <div className="game-code-box">
                <h2>Game code</h2>
                <div className="game-code-chars">
                  <span className="game-code-hashtag">#</span>
                    {gameCode.split('').map((char, i) => (
                        <span key={i} className="game-code-char">{char}</span>
                    ))}
                </div>
            </div>

        <section className="players-card">
          <div className="players-card-header">
            <h2>Players</h2>
            <h2>({playerCount}/{maxPlayers})</h2>
          </div>
          <ul>
            {users.map((user) => (
              <li key={user.userId}>{user.displayName}</li>
            ))}
          </ul>
        </section>

        <button
          type="button"
          className={`button lobby-start-button ${canStart ? 'active' : 'inactive'}`}
          onClick={onStartGame}
          disabled={!canStart || startState === 'loading'}
        >
          {startButtonText}
        </button>

        {!canStart && (
          <button type="button" className="button" onClick={onEnableLocalStart}>
            Enable Local Start (Testing)
          </button>
        )}

        {startState === 'success' && (
          <p className="lobby-feedback success">Game start request sent.</p>
        )}
        {startState === 'error' && (
          <p className="lobby-feedback error">Could not start the game yet. Try again.</p>
        )}
        </div>
      </section>
    </main>
  );
}

export default StartGameLobbyPage;
