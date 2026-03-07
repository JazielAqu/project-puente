import { INTERNAL_API_URL, PUBLIC_API_URL } from '../../config/api';

function HomePage({
  apiStatus,
  message,
  onOpenLoteria,
  onOpenCoLearning,
  onOpenJoinCode,
}) {
  return (
    <main className="app">
      <section className="hero-section">
        <h1>Welcome to Puente</h1>
        <h3>An English language learning website for families</h3>
      </section>
      <section>
        <div className="feature-grid">
          <button type="button" className="feature-card" onClick={onOpenLoteria}>
            <h2>Loteria</h2>
            <p>Start a multiplayer loteria game.</p>
          </button>

          <button type="button" className="feature-card" onClick={onOpenCoLearning}>
            <h2>Co-learning Game</h2>
            <p>Start a co-learning game room.</p>
          </button>

          <button type="button" className="feature-card" onClick={onOpenJoinCode}>
            <h2>Join Lobby</h2>
            <p>Enter a game code and connect to a room.</p>
          </button>
        </div>

        <h2>API Hello Check</h2>
        <p>
          <strong>Public API URL:</strong> <code>{PUBLIC_API_URL}</code>
        </p>
        <p>
          <strong>Render Internal URL:</strong>{' '}
          <code>{INTERNAL_API_URL || 'Not set'}</code>
        </p>
        <p>
          <strong>Status:</strong> {apiStatus}
        </p>
        <p>
          <strong>Message:</strong> {message || 'Waiting for response...'}
        </p>
      </section>
    </main>
  );
}

export default HomePage;
