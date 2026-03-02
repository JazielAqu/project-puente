import { useState } from 'react';
import { joinLobbyWithCode } from './services';

function JoinGameCodePage({ onBackHome, onJoinSuccess }) {
  const [gameCode, setGameCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitState, setSubmitState] = useState('idle');
  const [error, setError] = useState('');

  const onSubmit = async (event) => {
    event.preventDefault();
    setSubmitState('loading');
    setError('');

    try {
      const joinedLobby = await joinLobbyWithCode({ gameCode, displayName });
      setSubmitState('success');
      onJoinSuccess(joinedLobby);
    } catch (joinError) {
      setSubmitState('error');
      setError(joinError.message || 'Could not join lobby.');
    }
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
