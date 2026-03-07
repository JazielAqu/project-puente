import { useMemo, useState } from 'react';
import {
  declareLoteriaWin,
  drawNextLoteriaCard,
  getLoteriaView,
  markLoteriaCell,
} from './services';

function LoteriaPage({ roomId, role, userId, onBackHome }) {
  const effectiveRoomId = roomId || 'loteria-local-room';
  const currentRole = role === 'participant' ? 'participant' : 'host';
  const effectiveUserId = userId || (currentRole === 'host' ? 'host_local' : 'guest_local');

  const [gameView, setGameView] = useState(() =>
    getLoteriaView({ roomId: effectiveRoomId, userId: effectiveUserId }),
  );
  const [feedback, setFeedback] = useState('');
  const [actionState, setActionState] = useState('idle');

  const calledCount = gameView.calledCardIds.length;
  const deckCount = gameView.deckCardIds.length;

  const completionText = useMemo(() => {
    if (gameView.status === 'completed' && gameView.winnerUserId) {
      return `Game finished. Winner: ${gameView.winnerUserId}`;
    }

    if (gameView.status === 'completed') {
      return 'Game finished. Deck exhausted.';
    }

    return `Cards called: ${calledCount}/${deckCount}`;
  }, [calledCount, deckCount, gameView.status, gameView.winnerUserId]);

  const refreshView = () => {
    setGameView(getLoteriaView({ roomId: effectiveRoomId, userId: effectiveUserId }));
  };

  const onDrawNext = async () => {
    if (currentRole !== 'host' || actionState === 'loading') return;

    setActionState('loading');
    setFeedback('');

    try {
      await drawNextLoteriaCard({
        gameId: gameView.gameId,
        roomId: effectiveRoomId,
        userId: effectiveUserId,
      });
      refreshView();
      setActionState('idle');
      setFeedback('Drew the next loteria card.');
    } catch (error) {
      setActionState('error');
      setFeedback(error.message || 'Could not draw next card.');
    }
  };

  const onMarkCell = async (cellIndex) => {
    if (actionState === 'loading' || gameView.status !== 'active') return;

    setActionState('loading');
    setFeedback('');

    try {
      await markLoteriaCell({
        gameId: gameView.gameId,
        roomId: effectiveRoomId,
        userId: effectiveUserId,
        cellIndex,
      });
      refreshView();
      setActionState('idle');
      setFeedback('Marked card successfully.');
    } catch (error) {
      setActionState('error');
      setFeedback(error.message || 'Could not mark this card.');
    }
  };

  const onDeclareWin = async () => {
    if (!gameView.canDeclareWin || actionState === 'loading') return;

    setActionState('loading');
    setFeedback('');

    try {
      await declareLoteriaWin({
        gameId: gameView.gameId,
        roomId: effectiveRoomId,
        userId: effectiveUserId,
      });
      refreshView();
      setActionState('idle');
      setFeedback('Win declared.');
    } catch (error) {
      setActionState('error');
      setFeedback(error.message || 'Could not declare win yet.');
    }
  };

  return (
    <main className="app">
      <section className="card loteria-card">
        <div className="loteria-header-row">
          <div>
            <h1>Loteria</h1>
            <p className="loteria-subtle">
              Room: {effectiveRoomId} | Role: {currentRole} | User: {effectiveUserId}
            </p>
          </div>
          <button type="button" className="button" onClick={onBackHome}>
            Back to Home
          </button>
        </div>

        <section className="loteria-current-card">
          <h2>Current Card</h2>
          {gameView.currentCard ? (
            <article className="loteria-current-card-box">
              <img src={gameView.currentCard.imageSrc} alt={gameView.currentCard.name} />
              <p>{gameView.currentCard.name}</p>
            </article>
          ) : (
            <p className="loteria-subtle">No card called yet.</p>
          )}

          <p className="loteria-subtle">{completionText}</p>

          <button
            type="button"
            className={`button loteria-call-button ${currentRole === 'host' ? 'active' : 'inactive'}`}
            onClick={onDrawNext}
            disabled={currentRole !== 'host' || gameView.status !== 'active' || actionState === 'loading'}
          >
            {currentRole === 'host' ? 'Call Next Card' : 'Host controls card calling'}
          </button>
        </section>

        <section className="loteria-board-panel">
          <h2>Your 4x4 Board</h2>
          <div className="loteria-board-grid">
            {gameView.boardCells.map((cell) => {
              const isMarked = gameView.markedCellIndices.includes(cell.cellIndex);
              const isCalled = gameView.calledCardIds.includes(cell.cardId);

              return (
                <button
                  key={cell.cellIndex}
                  type="button"
                  className={`loteria-cell ${isMarked ? 'marked' : ''} ${isCalled ? 'called' : ''}`}
                  onClick={() => onMarkCell(cell.cellIndex)}
                  disabled={gameView.status !== 'active' || isMarked || actionState === 'loading'}
                >
                  <img src={cell.imageSrc} alt={cell.name} />
                  <span>{cell.name}</span>
                </button>
              );
            })}
          </div>

          <div className="loteria-actions">
            <button
              type="button"
              className={`button loteria-declare-button ${gameView.canDeclareWin ? 'active' : 'inactive'}`}
              onClick={onDeclareWin}
              disabled={!gameView.canDeclareWin || gameView.status !== 'active' || actionState === 'loading'}
            >
              Declare Win
            </button>
          </div>
        </section>

        <section className="loteria-called-strip">
          <h3>Called Cards</h3>
          <div className="loteria-called-list">
            {gameView.calledCards.length === 0 && <p className="loteria-subtle">No cards called.</p>}
            {gameView.calledCards.map((card) => (
              <article key={card.cardId} className="loteria-called-item">
                <img src={card.imageSrc} alt={card.name} />
                <span>{card.name}</span>
              </article>
            ))}
          </div>
        </section>

        {feedback && (
          <p className={`lobby-feedback ${actionState === 'error' ? 'error' : 'success'}`}>
            {feedback}
          </p>
        )}
      </section>
    </main>
  );
}

export default LoteriaPage;
