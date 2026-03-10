import { useEffect, useMemo, useRef, useState } from 'react';
import {
  declareLoteriaWin,
  drawNextLoteriaCard,
  getLoteriaView,
  markLoteriaCell,
  syncLoteriaCalledCards,
  toggleLoteriaAutoDraw,
} from './services';
import loteriaLogo from '../../assets/graphics/home-page/loteria_logo.png';
import CelebrationModal from '../components/CompletionModal'

const START_COUNTDOWN_SECONDS = 8;

function LoteriaPage({ roomId, role, userId, onBackHome }) {
  const effectiveRoomId = roomId || 'loteria-local-room';
  const currentRole = role === 'participant' ? 'participant' : 'host';
  const effectiveUserId = userId || (currentRole === 'host' ? 'host_local' : 'guest_local');
  const isHostController = currentRole === 'host' && effectiveUserId === 'host_local';

  const [gameView, setGameView] = useState(() =>
    getLoteriaView({ roomId: effectiveRoomId, userId: effectiveUserId }),
  );
  const [feedback, setFeedback] = useState('');
  const [actionState, setActionState] = useState('idle');
  const [startCountdown, setStartCountdown] = useState(() => (
    gameView.status === 'active' && gameView.calledCardIds.length === 0
      ? START_COUNTDOWN_SECONDS
      : 0
  ));
  const [didInitialSync, setDidInitialSync] = useState(false);
  const autoDrawInFlightRef = useRef(false);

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

  useEffect(() => {
    let cancelled = false;
    setDidInitialSync(false);

    const runInitialSync = async () => {
      try {
        await syncLoteriaCalledCards({
          gameId: gameView.gameId,
          roomId: effectiveRoomId,
          userId: effectiveUserId,
        });
      } catch (_error) {
        // Keep page usable even if initial sync is temporarily unavailable.
      } finally {
        if (!cancelled) {
          refreshView();
          setDidInitialSync(true);
        }
      }
    };

    runInitialSync();
    return () => { cancelled = true; };
  }, [effectiveRoomId, effectiveUserId, gameView.gameId]);

  useEffect(() => {
    if (gameView.status !== 'active' || gameView.calledCardIds.length > 0) {
      setStartCountdown(0);
      return;
    }
    setStartCountdown((current) => (current > 0 ? current : START_COUNTDOWN_SECONDS));
  }, [gameView.calledCardIds.length, gameView.status]);

  useEffect(() => {
    if (startCountdown <= 0) return undefined;

    const timerId = window.setInterval(() => {
      setStartCountdown((current) => (current <= 1 ? 0 : current - 1));
    }, 1000);

    return () => { window.clearInterval(timerId); };
  }, [startCountdown]);

  useEffect(() => {
    if (
      !didInitialSync
      || !isHostController
      || gameView.status !== 'active'
      || gameView.autoDrawPaused
      || startCountdown > 0
    ) {
      return undefined;
    }

    const intervalMs = gameView.autoDrawIntervalMs || 4000;
    const timerId = window.setInterval(async () => {
      if (autoDrawInFlightRef.current) return;
      autoDrawInFlightRef.current = true;

      try {
        await drawNextLoteriaCard({
          gameId: gameView.gameId,
          roomId: effectiveRoomId,
          userId: effectiveUserId,
        });
        refreshView();
      } catch (_error) {
        // Auto draw should not break player interaction loop.
      } finally {
        autoDrawInFlightRef.current = false;
      }
    }, intervalMs);

    return () => { window.clearInterval(timerId); };
  }, [
    isHostController,
    didInitialSync,
    effectiveRoomId,
    effectiveUserId,
    gameView.autoDrawIntervalMs,
    gameView.autoDrawPaused,
    gameView.gameId,
    gameView.status,
    startCountdown,
  ]);

  useEffect(() => {
    if (isHostController || gameView.status !== 'active') return undefined;

    let stopped = false;
    const sync = async () => {
      try {
        await syncLoteriaCalledCards({
          gameId: gameView.gameId,
          roomId: effectiveRoomId,
          userId: effectiveUserId,
        });
        if (!stopped) refreshView();
      } catch (_error) {
        // Participant sync should not block local play interactions.
      }
    };

    sync();
    const timerId = window.setInterval(sync, 1000);

    return () => {
      stopped = true;
      window.clearInterval(timerId);
    };
  }, [isHostController, effectiveRoomId, effectiveUserId, gameView.gameId, gameView.status]);

  const onDrawNext = async () => {
    if (!didInitialSync || !isHostController || actionState === 'loading' || startCountdown > 0) return;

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

  const onToggleAutoDraw = () => {
    if (!didInitialSync || !isHostController || gameView.status !== 'active' || startCountdown > 0) return;
    toggleLoteriaAutoDraw({
      roomId: effectiveRoomId,
      paused: !gameView.autoDrawPaused,
    });
    refreshView();
    setFeedback(gameView.autoDrawPaused ? 'Auto draw resumed.' : 'Auto draw paused.');
    setActionState('idle');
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

  const [showRulesModal, setShowRulesModal] = useState(true);
  const [showResultModal, setShowResultModal] = useState(false);
  const isWinner = gameView.winnerUserId === effectiveUserId;

  useEffect(() => {
    if (gameView.status === 'completed') {
      setShowResultModal(true);
    }
  }, [gameView.status]);

  return (
    <main className="app">
      <section className="card loteria-card">

        {/* Header */}
        <div className="loteria-header-row">
          <div>
            <h1>Lotería</h1>
            <p className="loteria-subtle">
              Room: {effectiveRoomId} | Role: {currentRole} | User: {effectiveUserId}
            </p>
          </div>
          <button type="button" className="cancel-button" onClick={onBackHome}>
            Back to Home
          </button>
        </div>

        {/* Main Layout */}
        <div className="loteria-layout">

          {/* Left Rail */}
          <section className="loteria-left-rail">

            {/* Current Card */}
            <article className="loteria-panel loteria-current-card">
              <div className="loteria-panel-header">
                <h2>Current Card</h2>
                <p className="loteria-subtle">{completionText}</p>
              </div>
              {gameView.currentCard ? (
                <article className="loteria-current-card-box">
                  <img src={gameView.currentCard.imageSrc} alt={gameView.currentCard.name} />
                  <p>{gameView.currentCard.name}</p>
                </article>
              ) : (
                <div className="loteria-empty-state">
                  <p className="loteria-subtle">No card called yet.</p>
                </div>
              )}
            </article>

            {/* How to Win */}
            <article className="loteria-panel loteria-placeholder-panel">
              <div className="loteria-panel-header">
                <h3>How to Win</h3>
              </div>
              <div className="loteria-placeholder-box">
              <div className="rules-board-preview">
                {Array.from({ length: 16 }, (_, i) => (
                  <div
                    key={i}
                    className={`rules-cell ${i >= 4 && i <= 7 ? 'rules-cell-marked' : ''}`}
                  />
                ))}
              </div>
              </div>
            </article>

          </section>

          {/* Board */}
          <section className="loteria-panel loteria-board-panel">
            <div className="loteria-panel-header">
              <h2>Your 4×4 Board</h2>
              <p className="loteria-subtle">Tap a card when it has been called.</p>
            </div>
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
                    <span><p>{cell.name}</p></span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Actions */}
          <section className="loteria-panel loteria-actions-panel">
            <div className="loteria-panel-header">
              <h2>Actions</h2>
            </div>

            <div className="loteria-control-stack">

              {/* Status box */}
              <div className="loteria-status-box">
                <span className="loteria-status-number">
                  {startCountdown > 0 ? startCountdown : '0'}
                </span>
                <span className="loteria-status-label">
                  {startCountdown > 0
                    ? `second${startCountdown === 1 ? '' : 's'} before game starts...`
                    : 'Game in progress...'}
                </span>
              </div>

              {/* Pause / Resume Auto Draw */}
              <button
                type="button"
                className={`button loteria-auto-toggle ${gameView.autoDrawPaused ? 'paused' : 'running'}`}
                onClick={onToggleAutoDraw}
                disabled={!didInitialSync || gameView.status !== 'active' || startCountdown > 0}
              >
                {gameView.autoDrawPaused ? 'Resume Auto Draw' : 'Pause Auto Draw'}
              </button>

              {/* Call Next Card */}
              <button
                type="button"
                className={`button loteria-call-button ${currentRole === 'host' ? 'active' : 'inactive'}`}
                onClick={onDrawNext}
                disabled={
                  !isHostController
                  || !didInitialSync
                  || gameView.status !== 'active'
                  || actionState === 'loading'
                  || startCountdown > 0
                  || gameView.autoDrawPaused
                }
              >
                {isHostController
                  ? (startCountdown > 0
                      ? `Game starts in ${startCountdown}s`
                      : (gameView.autoDrawPaused ? 'Auto draw is paused' : 'Call Next Card'))
                  : 'Host controls card calling'}
              </button>

              {/* ¡Lotería! declare win */}
              <button
                type="button"
                className={`button loteria-declare-button loteria-declare-button-large ${
                  gameView.status !== 'active'
                    ? 'inactive'
                    : gameView.canDeclareWin
                      ? 'can-win'
                      : 'active'
                }`}
                onClick={onDeclareWin}
                disabled={!gameView.canDeclareWin || gameView.status !== 'active' || actionState === 'loading'}
              >
                ¡Lotería!
              </button>

            </div>
          </section>
        </div>

        {feedback && (
          <p className={`lobby-feedback ${actionState === 'error' ? 'error' : 'success'}`}>
            {feedback}
          </p>
        )}
      </section>

      {/* Rules Modal */}
      {showRulesModal && (
        <div className="modal-overlay">
          <div className="rules-modal-box">
            <div className="rules-modal-header">
              <h2>HOW TO WIN</h2>
            </div>
            <div className="rules-modal-body">
              <div className="rules-board-preview">
                {Array.from({ length: 16 }, (_, i) => (
                  <div
                    key={i}
                    className={`rules-cell ${i >= 4 && i <= 7 ? 'rules-cell-marked' : ''}`}
                  />
                ))}
              </div>
              <p className="rules-main-text">4 IN A ROW!</p>
              <p className="rules-sub-text">VERTICAL OR HORIZONTAL</p>
              <div className="rules-countdown-badge">
                {startCountdown > 0 ? startCountdown : '!'}
              </div>
            </div>
            <button className="rules-close-button" onClick={() => setShowRulesModal(false)}>
              Got it!
            </button>
          </div>
        </div>
      )}

      {/* Result Modal */}
      {showResultModal && (
        <CelebrationModal
          title={isWinner ? "Congratulations! You won!" : "You'll get 'em next time!"}
          onClose={() => setShowResultModal(false)}
          showConfetti={isWinner}
        />
      )}
    </main>
  );
}

export default LoteriaPage;