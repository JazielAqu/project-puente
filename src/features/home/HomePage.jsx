import CreateGameButton from './components/CreateGameButton.jsx';
import colearningLogo from '../../assets/graphics/home-page/colearning_logo.png';
import loteriaLogo from '../../assets/graphics/home-page/loteria_logo.png';
import puenteLogo from '../../assets/graphics/home-page/puente_logo.png';

function HomePage({
  onOpenLoteria,
  onOpenCoLearning,
  onOpenJoinCode,
  socket,
}) {
  return (
    <main className="home-page">
      <section className="hero-section">
        <img src={puenteLogo} alt="Puente logo" />
        <h1>Welcome to Puente</h1>
        <h3>An English language learning website for families</h3>
      </section>
      <section className="games-container">
        <h1>Learning Games</h1>
        <div className="feature-grid">
          <CreateGameButton 
            icon={<img src={colearningLogo} alt="Co-learning game" />}
            socket = {socket}
            title = "Co-learning Game"
            subtitle = "A collaborative role play game designed to help bilingual families practice conversations. Players act out simple scripts together while learning vocabulary and pronunciation."
            onOpenGame = {onOpenCoLearning} 
            gameType = 'cl'
            onJoin={onOpenJoinCode}
          />

          <CreateGameButton 
            icon={<img src={loteriaLogo} alt="Loteria game" />}
            socket = {socket}
            title = "Loteria"
            subtitle = "A new version of Lotería designed to help Spanish speakers learn English. Players match illustrated cards while practicing vocabulary and pronunciation."
            onOpenGame = {onOpenLoteria} 
            gameType = 'lot'
            onJoin={onOpenJoinCode}
          />
        </div>
      </section>
    </main>
  );
}

export default HomePage;
