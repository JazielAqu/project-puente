import { useEffect, useMemo, useState } from 'react';
import { createLobby, startLobbyGame } from './services';
import { getLobbyByRoomId } from './localLobbyStore';
import useStore from '../../store/globalStore';
import { socket } from '../../App';

const GAME_TYPE_MAP = {
  lot: 'loteria',
  cl: 'co-learning',
};

function StartGameLobbyPage({ gameType: routeGameType, onBackHome, onEnterGame }) {
  const gameData = useStore((s) => s.gameData);
  const setGameData = useStore((s) => s.setGameData);

  const [localFallbackReady, setLocalFallbackReady] = useState(false);

  const gameType = GAME_TYPE_MAP[gameData?.type] ?? routeGameType ?? 'loteria';
  const roomId = gameData?.roomID ?? '';
  const gameCode = String(gameData?.code ?? '-----');
  const maxPlayers = gameData?.max ?? (gameType === 'loteria' ? 8 : 2);
  const users = gameData?.users ?? [];
  const playerCount = users.length;
  const hasEnoughPlayers = playerCount > 1;
  const canStart = hasEnoughPlayers || Boolean(gameData?.localMode);

  const [roomName, setRoomName] = useState(`${gameType} Room`);
  const [startState, setStartState] = useState('idle');

  useEffect(() => {
    if (gameData) {
      setLocalFallbackReady(false);
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setLocalFallbackReady(true);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [gameData]);

  useEffect(() => {
    if (!roomId) return undefined;

    const syncFromLocalLobby = () => {
      const localLobby = getLobbyByRoomId(roomId);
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
  }, [gameData, gameType, roomId, setGameData]);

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
    if (!gameData) return;

    setGameData({
      ...gameData,
      localMode: true,
    });
  };

  if (!gameData) {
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
      <section className="card lobby-card">
        <h1>Start_Game_Lobby</h1>
        <p className="lobby-game-type">{gameType}</p>

        <div className="game-room-input">
          <label htmlFor="game-room">Game Room</label>
          <p>Share the code with your family!</p>
          <input
            id="game-room"
            type="text"
            value={roomName}
            onChange={(event) => setRoomName(event.target.value)}
          />
        </div>

        <div className="game-code-box">
          <p>Game code</p>
          <strong>{gameCode}</strong>
        </div>

        <section className="players-card">
          <h2>Players ({playerCount}/{maxPlayers})</h2>
          <ul>
            {users.map((userId) => (
              <li key={userId}>{userId}</li>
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

        <button type="button" className="button" onClick={onBackHome}>
          Back to Home
        </button>
      </section>
    </main>
  );
}

export default StartGameLobbyPage;
