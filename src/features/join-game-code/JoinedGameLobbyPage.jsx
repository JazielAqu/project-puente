import { useEffect, useMemo, useState } from 'react';
import { getJoinedLobbyState } from './services';

const GAME_SETTINGS = {
  loteria: {
    title: 'Loteria',
    maxPlayers: 8,
  },
  'co-learning': {
    title: 'Co-learning Game',
    maxPlayers: 2,
  },
};

function JoinedGameLobbyPage({ gameType, gameCode, roomId, userId, onBackHome, onEnterGame }) {
  const settings = GAME_SETTINGS[gameType] || GAME_SETTINGS.loteria;

  const [players, setPlayers] = useState([]);
  const [lobbyStatus, setLobbyStatus] = useState('waiting');
  const [loadError, setLoadError] = useState('');
  const [transitionState, setTransitionState] = useState('idle');

  useEffect(() => {
    let cancelled = false;

    const loadState = async () => {
      try {
        const state = await getJoinedLobbyState({ roomId, gameCode, gameType });
        if (cancelled) return;
        setPlayers(state.players || []);
        setLobbyStatus(state.status || 'waiting');
        setLoadError('');
      } catch (error) {
        if (cancelled) return;
        setLoadError(error.message || 'Could not load lobby.');
      }
    };

    loadState();
    const intervalId = window.setInterval(loadState, 3000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [gameCode, gameType, roomId]);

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
        roomId,
        role: 'participant',
        userId,
      });
    }, 900);

    return () => window.clearTimeout(timeoutId);
  }, [gameType, onEnterGame, roomId, transitionState, userId]);

  const playerCount = players.length;
  const statusText = useMemo(() => {
    if (transitionState === 'starting') {
      return 'Host started the game. Starting in a moment...';
    }
    return `Waiting for the host to start... (${playerCount}/${settings.maxPlayers})`;
  }, [playerCount, settings.maxPlayers, transitionState]);

  return (
    <main className="app">
      <section className="card lobby-card">
        <h1>Start_Game_Lobby</h1>
        <p className="lobby-game-type">{settings.title}</p>

        <div className="game-room-input">
          <label>Game Room</label>
          <p>Share the code with your family!</p>
          <input type="text" value={`${settings.title} Room`} readOnly />
        </div>

        <div className="game-code-box">
          <p>Game code</p>
          <strong>{gameCode}</strong>
        </div>

        <section className="players-card">
          <h2>Players ({playerCount}/{settings.maxPlayers})</h2>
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

        {loadError && <p className="lobby-feedback error">{loadError}</p>}

        <button type="button" className="button" onClick={onBackHome}>
          Back to Home
        </button>
      </section>
    </main>
  );
}

export default JoinedGameLobbyPage;
