import { useEffect, useMemo, useState } from 'react';
import { getLobbyByRoomId } from '../start-game-lobby/localLobbyStore';
import useStore from '../../store/globalStore';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons'

const GAME_TYPE_MAP = {
  lot: 'loteria',
  cl: 'co-learning',
};

function normalizePlayers(users) {
  if (!Array.isArray(users)) return [];

  return users.map((user, index) => {
    if (typeof user === 'string') {
      return { userId: user || `user_${index + 1}`, displayName: user || `Player ${index + 1}` };
    }

    return {
      userId: user?.userId || user?.id || `user_${index + 1}`,
      displayName: user?.displayName || user?.name || `Player ${index + 1}`,
    };
  });
}

function JoinedGameLobbyPage({ gameType: routeGameType, gameCode: routeGameCode, roomId, userId, onBackHome, onEnterGame }) {
  const gameData = useStore((s) => s.gameData);
  const setGameData = useStore((s) => s.setGameData);

  const gameType = GAME_TYPE_MAP[gameData?.type] || routeGameType || 'loteria';
  const gameCode = String(gameData?.code ?? routeGameCode ?? '-----');
  const resolvedRoomId = roomId || gameData?.roomID || '';
  const maxPlayers = gameData?.max ?? (gameType === 'loteria' ? 8 : 2);
  const players = normalizePlayers(gameData?.users ?? []);
  const playerCount = players.length;
  const lobbyStatus = gameData?.status ?? 'waiting';
  const useLocalLobbySync = Boolean(gameData?.localMode);

  const [transitionState, setTransitionState] = useState('idle');

  useEffect(() => {
    if (!resolvedRoomId || !useLocalLobbySync) return undefined;

    const syncFromLocalLobby = () => {
      const localLobby = getLobbyByRoomId(resolvedRoomId);
      if (!localLobby) return;

      const nextUsers = (localLobby.players || []).map((player) => player.displayName);
      const currentUsers = Array.isArray(gameData?.users) ? gameData.users : [];
      const usersChanged = nextUsers.join('|') !== currentUsers.join('|');
      const statusChanged = (localLobby.status || 'waiting') !== (gameData?.status || 'waiting');

      if (!usersChanged && !statusChanged && gameData?.localMode) return;

      setGameData({
        ...gameData,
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
  }, [gameData, gameType, resolvedRoomId, setGameData, useLocalLobbySync]);

  useEffect(() => {
    if (lobbyStatus === 'active' && transitionState === 'idle') {
      setTransitionState('starting');
    }
  }, [lobbyStatus, transitionState]);

  useEffect(() => {
    if (transitionState !== 'starting') return undefined;

    const timeoutId = window.setTimeout(() => {
      onEnterGame({
        gameType,
        roomId: resolvedRoomId,
        role: 'participant',
        userId,
      });
    }, 900);

    return () => window.clearTimeout(timeoutId);
  }, [gameType, onEnterGame, resolvedRoomId, transitionState, userId]);

  const statusText = useMemo(() => {
    if (transitionState === 'starting') {
      return 'Host started the game. Starting in a moment...';
    }
    return `Waiting for the host to start... (${playerCount}/${maxPlayers})`;
  }, [playerCount, maxPlayers, transitionState]);

  if (gameData === undefined && !routeGameCode) {
    return (
      <main className="app">
        <section className="card lobby-card">
          <p>Loading lobby...</p>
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
            {players.map((player) => (
              <li key={player.userId}>{player.displayName}</li>
            ))}
          </ul>
        </section>

        <button
          type="button"
          className={`button lobby-start-button ${transitionState === 'starting' ? 'active' : 'inactive'}`}
          disabled
        >
          {statusText}
        </button>
        </div>
      </section>
    </main>
  );
}

export default JoinedGameLobbyPage;
