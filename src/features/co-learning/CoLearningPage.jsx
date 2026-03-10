import { useEffect, useMemo, useState } from 'react';
import {
  clearCoLearningSession,
  emitNextLine,
  emitSetLesson,
  emitFinishLesson,
  emitEndLesson,
  fetchAvailableLessons,
  fetchLessonScript,
  resetCoLearningToChoosing,
} from './services';
import useStore from '../../store/globalStore';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faBasketShopping, faUtensils, faCompass } from '@fortawesome/free-solid-svg-icons'
import CelebrationModal from '../components/CompletionModal'

const lessonIcons = {
  'grocery-store': faBasketShopping,
  'restaurant': faUtensils,
  'asking-for-directions': faCompass,
}

function CoLearningPage({ role, onBackHome }) {
  const cLSession = useStore((s) => s.cLSession);
  const gameData = useStore((s) => s.gameData);
  const usersList = useStore((s) => s.gameData?.usersList ?? []);

  const currentRole = role === 'participant' ? 'participant' : 'host';

  // sessionCode comes from gameData so both players reference the same session.
  const sessionCode = gameData?.code ? String(gameData.code) : null;

  const [loadState, setLoadState] = useState('loading');
  const [lessons, setLessons] = useState([]);
  const [usingFallbackLessons, setUsingFallbackLessons] = useState(false);
  const [actionState, setActionState] = useState('idle');

  // Derive display values from cLSession (the shared socket-driven store).
  const script = cLSession?.script ?? null;
  const currLine = cLSession?.currLine ?? 0;
  const sessionStatus = cLSession?.status ?? 'choosing';

  const currentLine = Array.isArray(script) ? script[currLine] : null;
  const totalLines = Array.isArray(script) ? script.length : 0;
  const completedLines = sessionStatus === 'finished' ? totalLines : currLine;
  const progressPercent = totalLines > 0 ? Math.round((completedLines / totalLines) * 100) : 0;

    // Whose turn it is is determined by the current line's speaker field.
  const activeRole = currentLine?.speaker ?? 'host';
  const isActiveTurn = activeRole === currentRole;
  const isChoosing = sessionStatus === 'choosing' || !cLSession;
  const isLearning = sessionStatus === 'in progress';
  const isFinished = sessionStatus === 'finished';

  useEffect(() => {
    if (!sessionCode) return;
    let cancelled = false;

    const loadLessons = async () => {
      setLoadState('loading');
      const result = await fetchAvailableLessons({ roomId: sessionCode });
      if (cancelled) return;
      setLessons(result.lessons);
      setUsingFallbackLessons(result.usingFallback);
      setLoadState('ready');
    };

    loadLessons();
    return () => { cancelled = true; };
  }, [sessionCode]);

  // Host: fetch script from API, then emit to server to create the shared session.
  const onChooseLesson = async (lesson) => {
    if (currentRole !== 'host' || actionState === 'loading' || !sessionCode) return;

    setActionState('loading');
    try {
      const script = await fetchLessonScript({ lesson, roomId: sessionCode });
      emitSetLesson({ sessionCode, script });
      setActionState('idle');
    } catch (_error) {
      setActionState('error');
    }
  };

  useEffect(() => {
    if (!sessionCode || !cLSession) return;
    if (sessionStatus === 'finished') return;
    if (totalLines > 0 && currLine >= totalLines) {
      emitFinishLesson({ sessionCode });
    }
  }, [sessionCode, cLSession, sessionStatus, currLine, totalLines]);

  // Active player: tell the server to advance the line for both players.
  const onNextTurn = () => {
    if (!sessionCode) return;
    emitNextLine({ sessionCode });
  };

  const onChooseAnotherLesson = () => {
    emitEndLesson(cLSession.code);
    // resetCoLearningToChoosing(sessionCode);
  };

  const onEndSession = () => {
    emitEndLesson(sessionCode)
    onBackHome();
  };

  const [showModal, setShowModal] = useState(false)
  const [aloneInLobby, setAloneInLobby] = useState(false)

  // show modal when session becomes finished
  useEffect(() => {
      if (isFinished) setShowModal(true)
  }, [isFinished])

  // show modal when user is alone in lobby
  useEffect(() => {
    if (usersList.length === 1) {
      setAloneInLobby(true);
    }
  }, [usersList])

  // selectedLesson isn't in cLSession, so we track it locally for the heading.
  // It's display-only and doesn't need to be shared.
  const lessonHeading = useMemo(() => {
    if (!script) return 'Choose a Lesson';
    return cLSession?.lessonName || 'Current Lesson';
  }, [cLSession, script]);

   return (
    <main className="app">
      <section className="co-learning-selection">
        <div className="co-learning-header-row">
          <div>
            <h1>Co-learning</h1>
            <h3 className="co-learning-subtle">
              Session: {sessionCode} | Role: {currentRole}
            </h3>
          </div>
          <button type="button" className="cancel-button" onClick={onBackHome}>
            Cancel
          </button>
        </div>

        {isChoosing && (
          <section className="lesson-list-container">
            <h2>Choose A Game</h2>
            {currentRole === 'host' ? (
              <>
                <p>Select a lesson to start the co-learning session.</p>
                {loadState === 'loading' && (
                  <p className="co-learning-subtle">Loading lessons...</p>
                )}
                {usingFallbackLessons && (
                  <p className="lobby-feedback error">
                    Lesson API unavailable. Showing fallback lessons.
                  </p>
                )}
                <div className="lesson-card-list">
                  {lessons.map((lesson) => (
                    <article key={lesson.id} className="lesson-card">
                      <div className="lesson-card-image">
                        <FontAwesomeIcon icon={lessonIcons[lesson.id] || faBasketShopping}/>
                      </div>
                      <div className="lesson-card-content">
                        <p><strong>Name:</strong> {lesson.name}</p>
                        <p><strong>Difficulty:</strong> {lesson.difficulty}</p>
                        <p><strong>Time:</strong> {lesson.time}</p>
                      </div>
                      <button
                          type="button"
                          className="lesson-button"
                          disabled={actionState === 'loading'}
                          onClick={() => onChooseLesson(lesson)}
                        >
                          {actionState === 'loading' ? 'Starting...' : 'Choose Lesson'}
                      </button>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="co-learning-waiting">
                <p>Waiting for the host to choose...</p>
              </div>
            )}
          </section>
        )}

        {isLearning && (
          <section className="learning-process">
            <h2>{lessonHeading}</h2>
            <p className="co-learning-subtle">{cLSession?.description || 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.'}</p>
            <section className="learning-container">
              <div className="learning-progress-row">
                <h3>Progress: {completedLines}/{totalLines} lines</h3>
                <h3>{progressPercent}%</h3>
              </div>
              <div className="learning-progress-bar">
                <div className="learning-progress-fill" style={{ width: `${progressPercent}%` }} />
              </div>

              <div className={`learning-line-panel ${isActiveTurn ? '' : 'inactive'}`}>
                <p className="co-learning-subtle-lesson-role">Current speaker: {activeRole}</p>
                {isActiveTurn ? (
                  <>
                    <h2 className="learning-primary-line">{currentLine?.text || ''}</h2>
                    <button type="button" className="next-button" onClick={onNextTurn}>
                      Next
                    </button>
                  </>
                ) : (
                  <p className="learning-waiting-text">Waiting for your turn..</p>
                )}
              </div>

              {currentRole == 'host' && (
                <div className="co-learning-actions">
                  <button type="button" className="different-lesson-button" onClick={onChooseAnotherLesson}>
                    Choose Another Lesson
                  </button>
                  <button type="button" className="end-session-button" onClick={onEndSession}>
                    End Session
                  </button>
                </div>
              )}
            </section>
          </section>
        )}

        {isFinished && (
          <section className="finished-game">
            <h2>Finished Game</h2>
            <div className="finished-game-card">
              <p className="finished-message">Congratulations! You completed {lessonHeading}.</p>

              <div className="co-learning-actions">
                <button
                  type="button"
                  className="different-lesson-button"
                  onClick={onChooseAnotherLesson}
                  disabled={currentRole !== 'host'}
                >
                  Choose Different Lesson
                </button>
                <button type="button" className="end-session-button" onClick={onEndSession}>
                  End Session
                </button>
              </div>

              {currentRole !== 'host' && (
                <p className="co-learning-subtle">Only the host can start the next lesson.</p>
              )}
            </div>
          </section>
        )}
        {showModal && (
              <CelebrationModal
                  title="Congratulations, you finished a lesson!"
                  onClose={() => setShowModal(false)}
                  showConfetti={true}
              />
        )}
      </section>
      {aloneInLobby && (
          <div className="modal-overlay">
            <div className="modal-card">
              <h2>Your partner has left :(</h2>
              <p>It looks like the other player has disconnected.</p>
              <button
                type="button"
                className="end-session-button"
                onClick={() => {
                  setAloneInLobby(false);
                  onBackHome();
                }}
              >
                Back to Home
              </button>
            </div>
          </div>
        )}
    </main>
  );
}

export default CoLearningPage;
