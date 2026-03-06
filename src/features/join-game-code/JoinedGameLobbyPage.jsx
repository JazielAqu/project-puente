import { useEffect, useMemo, useState } from 'react';
import useStore from '../../store/globalStore';

const GAME_TYPE_MAP = {
  lot: 'loteria',
  cl: 'co-learning',
};

function JoinedGameLobbyPage({ onBackHome, onEnterGame }) {
  // get global gameData
  const gameData = useStore(s => s.gameData)

  // extract info from global data
  const gameType = GAME_TYPE_MAP[gameData?.type ?? 'loteria']
  const gameCode = String(gameData?.code ?? '-----');
  const maxPlayers = gameData?.max ?? (gameType === 'loteria' ? 8 : 2);
  const users = gameData?.users ?? [];
  const playerCount = users.length;
  const lobbyStatus = gameData?.status ?? 'waiting';

  // use local store for temp states
  const [transitionState, setTransitionState] = useState('idle');

  // watches for when host 'starts' game (on change of transition state)
  useEffect(() => {
    if (lobbyStatus !== 'active' || transitionState !== 'idle') return undefined;

    setTransitionState('starting');
    const timeoutId = window.setTimeout(() => {
      onEnterGame(gameType);
    }, 900);

    return () => window.clearTimeout(timeoutId);
  }, [gameType, lobbyStatus, onEnterGame, transitionState]);

  const statusText = useMemo(() => {
    if (transitionState === 'starting') {
      return 'Host started the game. Starting in a moment...';
    }
    return `Waiting for the host to start... (${playerCount}/${maxPlayers})`;
  }, [playerCount, maxPlayers, transitionState]);

  // if no game data loaded yet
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
          <label>Game Room</label>
          <p>Share the code with your family!</p>
          <input type="text" value={`${gameType} Room`} readOnly />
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
          className={`button lobby-start-button ${transitionState === 'starting' ? 'active' : 'inactive'}`}
          disabled
        >
          {statusText}
        </button>


        <button type="button" className="button" onClick={onBackHome}>
          Back to Home
        </button>
      </section>
    </main>
  );
}

export default JoinedGameLobbyPage;
