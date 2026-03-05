import { useEffect, useMemo, useState } from 'react';
import {
  createLobby,
  fetchLobbyState,
  startLobbyGame,
} from './services';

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

function StartGameLobbyPage({ gameType, onBackHome, onEnterGame }) {
  const settings = GAME_SETTINGS[gameType] || GAME_SETTINGS.loteria;

  const [roomName, setRoomName] = useState(`${settings.title} Room`);
  const [roomId, setRoomId] = useState('');
  const [gameCode, setGameCode] = useState('-----');
  const [players, setPlayers] = useState([{ userId: 'host_local', displayName: 'You (Host)' }]);
  const [status, setStatus] = useState('loading');
  const [startState, setStartState] = useState('idle');
  const [usingFallback, setUsingFallback] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadLobby = async () => {
      setStatus('loading');
      try {
        const lobby = await createLobby(gameType);
        if (!isMounted) return;

        setRoomId(lobby.roomId);
        setGameCode(lobby.gameCode);
        setPlayers(lobby.players);
        setUsingFallback(Boolean(lobby.usingFallback));
        setStatus('ready');
      } catch (_error) {
        if (!isMounted) return;
        setStatus('error');
      }
    };

    loadLobby();

    return () => {
      isMounted = false;
    };
  }, [gameType]);

  useEffect(() => {
    if (!roomId) return undefined;

    const pollLobby = async () => {
      try {
        const latest = await fetchLobbyState(gameType, roomId);
        setPlayers((currentPlayers) =>
          latest.players && latest.players.length > 0 ? latest.players : currentPlayers,
        );
      } catch (_error) {
        // Polling is best-effort while backend endpoints are under construction.
      }
    };

    const intervalId = window.setInterval(pollLobby, 5000);
    return () => window.clearInterval(intervalId);
  }, [gameType, roomId]);

  const playerCount = players.length;
  const hasEnoughPlayers = playerCount > 1;

  const startButtonText = useMemo(() => {
    if (startState === 'loading') return 'Starting game...';
    if (!hasEnoughPlayers) {
      return `Waiting for more players... (${playerCount}/${settings.maxPlayers})`;
    }

    return `Start Game (${playerCount}/${settings.maxPlayers})`;
  }, [hasEnoughPlayers, playerCount, settings.maxPlayers, startState]);

  const onStartGame = async () => {
    if (!hasEnoughPlayers || startState === 'loading') return;

    setStartState('loading');
    try {
      await startLobbyGame(gameType, roomId);
      setStartState('success');
      window.setTimeout(() => {
        onEnterGame({
          gameType,
          roomId,
          role: 'host',
          userId: 'host_local',
        });
      }, 700);
    } catch (_error) {
      setStartState('error');
    }
  };

  return (
    <main className="app">
      <section className="card lobby-card">
        <h1>Start_Game_Lobby</h1>
        <p className="lobby-game-type">{settings.title}</p>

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
          <h2>Players ({playerCount}/{settings.maxPlayers})</h2>
          <ul>
            {players.map((player) => (
              <li key={player.userId}>{player.displayName}</li>
            ))}
          </ul>
        </section>

        <button
          type="button"
          className={`button lobby-start-button ${hasEnoughPlayers ? 'active' : 'inactive'}`}
          onClick={onStartGame}
          disabled={!hasEnoughPlayers || startState === 'loading' || status !== 'ready'}
        >
          {startButtonText}
        </button>

        {startState === 'success' && (
          <p className="lobby-feedback success">Game start request sent.</p>
        )}
        {startState === 'error' && (
          <p className="lobby-feedback error">Could not start the game yet. Try again.</p>
        )}
        {usingFallback && (
          <p className="lobby-feedback error">
            Could not create lobby from API. Using local placeholder lobby.
          </p>
        )}

        <button type="button" className="button" onClick={onBackHome}>
          Back to Home
        </button>
      </section>
    </main>
  );
}

export default StartGameLobbyPage;
