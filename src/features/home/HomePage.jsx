import { INTERNAL_API_URL, PUBLIC_API_URL } from '../../config/api';

function HomePage({ apiStatus, message, onOpenLoteria, onOpenCoLearning }) {
  return (
    <main className="app">
      <section className="card">
        <h1>Puente</h1>
        <p>Choose a feature to start building.</p>

        <div className="feature-grid">
          <button type="button" className="feature-card" onClick={onOpenLoteria}>
            <h2>Loteria</h2>
            <p>Start a multiplayer loteria game.</p>
          </button>

          <button type="button" className="feature-card" onClick={onOpenCoLearning}>
            <h2>Co-learning Lesson</h2>
            <p>Open the language lesson flow.</p>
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
