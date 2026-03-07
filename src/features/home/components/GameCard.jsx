function GameCard({ icon, title, description, onStart, onJoin }) {
    return (
        <div className="flip-card">
            <div className="flip-card-inner">       {/* ← this was missing */}
                <div className="flip-card-front">
                    <div className="game-icon">{icon}</div>
                </div>
                <div className="flip-card-back">
                    <h2>{title}</h2>
                    <p>{description}</p>
                    <div className="card-buttons">
                        <button onClick={(e) => { e.stopPropagation(); onStart(); }}>Start</button>
                        <button onClick={(e) => { e.stopPropagation(); onJoin(); }}>Join</button>
                    </div>
                </div>
            </div>
        </div>
    )
}

export default GameCard