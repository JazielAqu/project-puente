import { INTERNAL_API_URL, PUBLIC_API_URL } from '../../config/api';
import CreateGameButton from './components/createGameButton.jsx';
import colearningLogo from '../../assets/graphics/home-page/colearning_logo.png';
import loteriaLogo from '../../assets/graphics/home-page/loteria_logo.png';
import puenteLogo from '../../assets/graphics/home-page/puente_logo.png';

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
        <img src={puenteLogo}/>
        <h1>Welcome to Puente</h1>
        <h3>An English language learning website for families</h3>
      </section>
      <section className="games-container">
        <h2>Learning Games</h2>
        <div className="feature-grid">
          <CreateGameButton 
            icon={<img src={loteriaLogo} alt="Loteria" />}
            socket = {socket}
            title = "Loteria"
            subtitle = "Start a multiplayer loteria game."
            onOpenGame = {onOpenLoteria} 
            gameType = 'lot'
            onJoin={onOpenJoinCode}
          />

          <CreateGameButton 
            icon={<img src={colearningLogo} alt="Loteria" />}
            socket = {socket}
            title = "Co-learning Game"
            subtitle = "Start a co-learning game room."
            onOpenGame = {onOpenCoLearning} 
            gameType = 'cl'
            onJoin={onOpenJoinCode}
          />
        </div>
      </section>
    </main>
  );
}

export default HomePage;
