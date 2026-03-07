import { INTERNAL_API_URL, PUBLIC_API_URL } from '../../config/api';
import CreateGameButton from './components/createGameButton.jsx';
import JoinGameButton from './components/joinGameButton.jsx';

function HomePage({
  apiStatus,
  message,
  onOpenLoteria,
  onOpenCoLearning,
  onOpenJoinCode,
  socket,
}) {
  return (
    <main className="app">
      <section className="hero-section">
        <h1>Welcome to Puente</h1>
        <h3>An English language learning website for families</h3>
      </section>
      <section>
        <div className="feature-grid">
          <CreateGameButton 
            socket = {socket}
            title = "Loteria"
            subtitle = "Start a multiplayer loteria game."
            onOpenGame = {onOpenLoteria} 
            gameType = 'lot'
          />

          <CreateGameButton 
            socket = {socket}
            title = "Co-learning Game"
            subtitle = "Start a co-learning game room."
            onOpenGame = {onOpenCoLearning} 
            gameType = 'cl'
          />

          <JoinGameButton 
            title = "Join Lobby"
            subtitle = "Enter a game code and connect to a room."
            onOpenGame = {onOpenJoinCode} 
          />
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
