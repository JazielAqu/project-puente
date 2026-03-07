import { useState, useRef, useEffect } from 'react';
import { joinLobbyWithCode, joinLobbyWithCodeLocal } from './services';
import useStore from '../../store/globalStore';

// incase server takes too long to respond,
// has timeout timer
const JOIN_TIMEOUT_MS = 8000;
const AUTO_LOCAL_JOIN_FALLBACK = import.meta.env.VITE_AUTO_LOCAL_JOIN_FALLBACK === 'true';

function normalizeCode(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 5);
}

function JoinGameCodePage({ onBackHome, onJoinSuccess }) {
  const gameData = useStore((s) => s.gameData);
  const setGameData = useStore((s) => s.setGameData);

  const [gameCode, setGameCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitState, setSubmitState] = useState('idle');
  const [error, setError] = useState('');

  // track if we are waiting for server response
  const waitingForResponse = useRef(false);
  const timeoutIdRef = useRef(null);

  useEffect(() => {
    if (!waitingForResponse.current) return;
    if (gameData === undefined) return; // not yet initialised

    if (gameData === null) {
      // gameData returns null in case of error (no/full lobby)
      setSubmitState('error');
      setError('Game code not found or lobby is full. Please try again.');
      waitingForResponse.current = false;
      return;
    }

    const expectedCode = normalizeCode(gameCode);
    const responseCode = normalizeCode(gameData?.code);
    if (!responseCode || responseCode !== expectedCode) {
      return;
    }

    // join was accepted => navigate to the lobby.
    waitingForResponse.current = false;
    if (timeoutIdRef.current) {
      window.clearTimeout(timeoutIdRef.current);
      timeoutIdRef.current = null;
    }
    setSubmitState('idle');
    onJoinSuccess({
      gameType: gameData?.type === 'cl' ? 'co-learning' : 'loteria',
      gameCode: String(gameData?.code ?? gameCode),
      roomId: gameData?.roomID || '',
      joinedUserId: displayName.trim() || 'participant_local',
    });
  }, [displayName, gameCode, gameData, onJoinSuccess]);

  useEffect(() => () => {
    if (timeoutIdRef.current) {
      window.clearTimeout(timeoutIdRef.current);
    }
  }, []);

  const onSubmit = (event) => {
    event.preventDefault();
    setError('');

    try {
      joinLobbyWithCode({ gameCode, displayName });

    } catch (joinError) {
      setError(joinError.message || 'Could not join lobby.');
      return
    }

    // toggle waitResponse to let us know we are waiting for
    // gameData to update
    setSubmitState('loading');
    waitingForResponse.current = true;

    // timeout in case the socket never responds (may become overloaded @ technigala?) (hope it never happens tho)
    timeoutIdRef.current = window.setTimeout(() => {
      if (!waitingForResponse.current) return;

      if (!AUTO_LOCAL_JOIN_FALLBACK) {
        waitingForResponse.current = false;
        setSubmitState('error');
        setError('No server response yet. Please try joining again.');
        return;
      }

      try {
        const localLobby = joinLobbyWithCodeLocal({ gameCode, displayName });
        waitingForResponse.current = false;
        setSubmitState('idle');
        setGameData({
          type: localLobby.gameType === 'co-learning' ? 'cl' : 'lot',
          roomID: localLobby.roomId,
          code: localLobby.gameCode,
          max: localLobby.maxPlayers,
          users: localLobby.players.map((player) => player.displayName),
          status: localLobby.status,
          localMode: true,
        });
        onJoinSuccess(localLobby);
        return;
      } catch (_error) {
        waitingForResponse.current = false;
        setSubmitState('error');
        setError('No server response and no matching local lobby found for this code.');
      }
    }, JOIN_TIMEOUT_MS);
  };

  return (
    <main className="app">
      <section className="card lobby-card">
        <h1>Join_Game_Code</h1>

        <div className="game-room-input">
          <label htmlFor="join-intro">Join a Game</label>
          <p id="join-intro">Ask the host for their game code and enter it below.</p>
        </div>

        <form className="join-form" onSubmit={onSubmit}>
          <label htmlFor="join-game-code">Enter Game Code</label>
          <input
            id="join-game-code"
            inputMode="numeric"
            maxLength={5}
            value={gameCode}
            onChange={(event) =>
              setGameCode(event.target.value.replace(/\D/g, '').slice(0, 5))
            }
            placeholder="12345"
          />

          <label htmlFor="join-display-name">Your Name</label>
          <input
            id="join-display-name"
            type="text"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            placeholder="Enter your name"
          />

          <button
            type="submit"
            className="button lobby-start-button active"
            disabled={submitState === 'loading'}
          >
            {submitState === 'loading' ? 'Joining...' : 'Join Lobby'}
          </button>
        </form>

        {error && <p className="lobby-feedback error">{error}</p>}

        <button type="button" className="button" onClick={onBackHome}>
          Back to Home
        </button>
      </section>
    </main>
  );
}

export default JoinGameCodePage;
