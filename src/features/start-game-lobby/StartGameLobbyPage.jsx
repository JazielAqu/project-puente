import { useEffect, useMemo, useState } from 'react';
import {
  createLobby,
  fetchLobbyState,
  startLobbyGame,
} from './services';
import useStore from '../../store/globalStore';

const GAME_TYPE_MAP = {
  lot: 'loteria',
  cl: 'co-learning',
};


function StartGameLobbyPage({ onBackHome }) {
  // get global game data from global store
  const gameData = useStore(s => s.gameData)

  // get display title from game type abbreivation
  const gameType = GAME_TYPE_MAP[gameData?.type] ?? 'loteria';

  // extract data from gameData object
  const roomId = gameData?.roomID ?? '';
  const gameCode = String(gameData?.code ?? '-----');
  const maxPlayers = gameData?.max ?? (gameType === 'loteria' ? 8 : 2);
  const users = gameData?.users ?? [];
  const playerCount = users.length;
  const hasEnoughPlayers = playerCount > 1;

  // set roomname + state with local stores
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
      await startLobbyGame(gameType, roomId);
      setStartState('success');
    } catch (_error) {
      setStartState('error');
    }
  };

  // if no game data loaded yet, return loading text
  if (!gameData) {
    return (
      <main className="app">
        <section className="card lobby-card">
          <p>Loading lobby...</p>
        </section>
      </main>
    );
  }

  // render lobby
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
