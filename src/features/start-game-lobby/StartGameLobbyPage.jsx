import { useMemo, useState } from 'react';
import { startLobbyGame } from './services';
import useStore from '../../store/globalStore';
import { socket } from '../../App';

const GAME_TYPE_MAP = {
  lot: 'loteria',
  cl: 'co-learning',
};

function StartGameLobbyPage({ onBackHome, onEnterGame }) {
  const gameData = useStore((s) => s.gameData);

  const gameType = GAME_TYPE_MAP[gameData?.type] ?? 'loteria';
  const roomId = gameData?.roomID ?? '';
  const gameCode = String(gameData?.code ?? '-----');
  const maxPlayers = gameData?.max ?? (gameType === 'loteria' ? 8 : 2);
  const users = gameData?.users ?? [];
  const playerCount = users.length;
  const hasEnoughPlayers = playerCount > 1;

  const [roomName, setRoomName] = useState(`${gameType} Room`);
  const [startState, setStartState] = useState('idle');

  const startButtonText = useMemo(() => {
    if (startState === 'loading') return 'Starting game...';
    if (!hasEnoughPlayers) {
      return `Waiting for more players... (${playerCount}/${maxPlayers})`;
    }

    return `Start Game (${playerCount}/${maxPlayers})`;
  }, [hasEnoughPlayers, playerCount, maxPlayers, startState]);

  const onStartGame = async () => {
    if (!hasEnoughPlayers || startState === 'loading') return;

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

  if (!gameData) {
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
          className={`button lobby-start-button ${hasEnoughPlayers ? 'active' : 'inactive'}`}
          onClick={onStartGame}
          disabled={!hasEnoughPlayers || startState === 'loading'}
        >
          {startButtonText}
        </button>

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
