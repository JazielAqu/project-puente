import { useEffect, useMemo, useState } from 'react';
import {
  advanceCoLearningTurn,
  chooseLessonForSession,
  clearCoLearningSession,
  fetchAvailableLessons,
  fetchLessonScript,
  getCoLearningSession,
  resetCoLearningToChoosing,
} from './services';

function CoLearningPage({ roomId, role, userId, onBackHome }) {
  const effectiveRoomId = roomId || 'co-learning-local-room';
  const currentRole = role === 'participant' ? 'participant' : 'host';

  const [loadState, setLoadState] = useState('loading');
  const [lessons, setLessons] = useState([]);
  const [usingFallbackLessons, setUsingFallbackLessons] = useState(false);
  const [session, setSession] = useState(() => getCoLearningSession(effectiveRoomId));
  const [actionState, setActionState] = useState('idle');

  useEffect(() => {
    let cancelled = false;

    const loadLessons = async () => {
      setLoadState('loading');
      const result = await fetchAvailableLessons({ roomId: effectiveRoomId });
      if (cancelled) return;
      setLessons(result.lessons);
      setUsingFallbackLessons(result.usingFallback);
      setLoadState('ready');
    };

    loadLessons();
    return () => {
      cancelled = true;
    };
  }, [effectiveRoomId]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setSession(getCoLearningSession(effectiveRoomId));
    }, 700);

    return () => window.clearInterval(intervalId);
  }, [effectiveRoomId]);

  const onChooseLesson = async (lesson) => {
    if (currentRole !== 'host' || actionState === 'loading') return;

    setActionState('loading');
    try {
      const script = await fetchLessonScript({ lesson, roomId: effectiveRoomId });
      const nextSession = chooseLessonForSession({
        roomId: effectiveRoomId,
        lesson,
        script,
      });
      setSession(nextSession);
      setActionState('idle');
    } catch (_error) {
      setActionState('error');
    }
  };

  const onNextTurn = () => {
    const nextSession = advanceCoLearningTurn(effectiveRoomId);
    setSession(nextSession);
  };

  const onChooseAnotherLesson = () => {
    const nextSession = resetCoLearningToChoosing(effectiveRoomId);
    setSession(nextSession);
  };

  const onEndSession = () => {
    clearCoLearningSession(effectiveRoomId);
    onBackHome();
  };

  const currentLine = session.script?.lines?.[session.currentLineIndex];
  const totalLines = session.script?.lines?.length || 0;
  const completedLines = session.status === 'finished' ? totalLines : session.currentLineIndex;
  const progressPercent = totalLines > 0 ? Math.round((completedLines / totalLines) * 100) : 0;
  const isActiveTurn = session.activeRole === currentRole;
  const isLearning = session.status === 'learning';
  const isChoosing = session.status === 'choosing';
  const isFinished = session.status === 'finished';

  const lessonHeading = useMemo(
    () => session.selectedLesson?.name || 'Choose a Lesson',
    [session.selectedLesson],
  );

  return (
    <main className="app">
      <section className="card co-learning-card">
        <div className="co-learning-header-row">
          <div>
            <h1>Co-learning</h1>
            <p className="co-learning-subtle">
              Room: {effectiveRoomId} | Role: {currentRole} {userId ? `| User: ${userId}` : ''}
            </p>
          </div>
          <button type="button" className="button" onClick={onBackHome}>
            Cancel
          </button>
        </div>

        {isChoosing && (
          <section>
            <h2>Choosing_game</h2>
            {currentRole === 'host' ? (
              <>
                <p>Select a lesson to start the co-learning session.</p>
                {loadState === 'loading' && <p className="co-learning-subtle">Loading lessons...</p>}
                {usingFallbackLessons && (
                  <p className="lobby-feedback error">
                    Lesson API unavailable. Showing fallback lessons.
                  </p>
                )}
                <div className="lesson-card-list">
                  {lessons.map((lesson) => (
                    <article key={lesson.id} className="lesson-card">
                      <div className="lesson-card-image" aria-hidden>
                        ICON
                      </div>
                      <div className="lesson-card-content">
                        <p>
                          <strong>Name:</strong> {lesson.name}
                        </p>
                        <p>
                          <strong>Difficulty:</strong> {lesson.difficulty}
                        </p>
                        <p>
                          <strong>Time:</strong> {lesson.time}
                        </p>
                        <button
                          type="button"
                          className="button"
                          disabled={actionState === 'loading'}
                          onClick={() => onChooseLesson(lesson)}
                        >
                          {actionState === 'loading' ? 'Starting...' : 'Choose Lesson'}
                        </button>
                      </div>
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
            <h2>Learning_process</h2>
            <h3>{lessonHeading}</h3>
            <p className="co-learning-subtle">{session.script?.description || ''}</p>

            <div className="learning-progress-row">
              <p>
                Progress: {completedLines}/{totalLines} lines
              </p>
              <p>{progressPercent}%</p>
            </div>
            <div className="learning-progress-bar">
              <div className="learning-progress-fill" style={{ width: `${progressPercent}%` }} />
            </div>

            <div className={`learning-line-panel ${isActiveTurn ? '' : 'inactive'}`}>
              <p className="co-learning-subtle">Current speaker: {session.activeRole}</p>
              {isActiveTurn ? (
                <>
                  <p className="learning-primary-line">{currentLine?.text || ''}</p>
                  <button type="button" className="button" onClick={onNextTurn}>
                    Next
                  </button>
                </>
              ) : (
                <p className="learning-waiting-text">Waiting for your turn..</p>
              )}
            </div>

            <div className="co-learning-actions">
              <button type="button" className="button" onClick={onChooseAnotherLesson}>
                Choose Another Lesson
              </button>
              <button type="button" className="button" onClick={onEndSession}>
                End Session
              </button>
            </div>
          </section>
        )}

        {isFinished && (
          <section className="finished-game">
            <h2>Finished_game</h2>
            <p className="finished-message">Congratulations! You completed {lessonHeading}.</p>

            <div className="co-learning-actions">
              <button
                type="button"
                className="button"
                onClick={onChooseAnotherLesson}
                disabled={currentRole !== 'host'}
              >
                Choose Different Lesson
              </button>
              <button type="button" className="button" onClick={onEndSession}>
                End Session
              </button>
            </div>

            {currentRole !== 'host' && (
              <p className="co-learning-subtle">Only the host can start the next lesson.</p>
            )}
          </section>
        )}
      </section>
    </main>
  );
}

export default CoLearningPage;
