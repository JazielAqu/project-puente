import { PUBLIC_API_URL } from '../../config/api';
import { socket } from '../../App';

const CO_LEARNING_STORE_KEY = 'puente:co-learning-sessions';

const FALLBACK_LESSONS = [
  {
    id: 'grocery-store',
    name: 'Grocery Store',
    difficulty: 'Beginner',
    time: '8 min',
    image: 'placeholder',
  },
  {
    id: 'restaurant',
    name: 'Restaurant',
    difficulty: 'Beginner',
    time: '10 min',
    image: 'placeholder',
  },
  {
    id: 'asking-for-directions',
    name: 'Asking for Directions',
    difficulty: 'Intermediate',
    time: '9 min',
    image: 'placeholder',
  },
];

function normalizeLesson(lesson, index) {
  return {
    id: lesson.id || lesson.lessonId || `lesson-${index + 1}`,
    name: lesson.name || lesson.title || `Lesson ${index + 1}`,
    difficulty: lesson.difficulty || 'Beginner',
    time: lesson.time || lesson.estimatedTime || '10 min',
    image: lesson.image || lesson.icon || 'placeholder',
  };
}

function fallbackScriptByLesson(lesson) {
  const scripts = {
    'grocery-store': {
      description: 'Practice buying common grocery items and asking for prices.',
      lines: [
        { speaker: 'host', text: 'Hola, estoy buscando arroz y frijoles.' },
        { speaker: 'participant', text: 'Claro, estan en el pasillo tres.' },
        { speaker: 'host', text: 'Gracias. Cuanto cuesta este paquete?' },
        { speaker: 'participant', text: 'Cuesta seis dolares con cincuenta centavos.' },
        { speaker: 'host', text: 'Perfecto, me llevo dos.' },
        { speaker: 'participant', text: 'Muy bien. Pasamos a pagar en la caja.' },
      ],
    },
    restaurant: {
      description: 'Practice ordering food, asking for recommendations, and paying.',
      lines: [
        { speaker: 'host', text: 'Buenas tardes, mesa para dos por favor.' },
        { speaker: 'participant', text: 'Claro, siganme. Quieren ver el menu?' },
        { speaker: 'host', text: 'Si, y que plato recomienda hoy?' },
        { speaker: 'participant', text: 'Recomiendo las enchiladas con arroz.' },
        { speaker: 'host', text: 'Perfecto, una orden de enchiladas por favor.' },
        { speaker: 'participant', text: 'Con gusto. Les traigo su orden en unos minutos.' },
      ],
    },
    'asking-for-directions': {
      description: 'Practice asking for directions and understanding location words.',
      lines: [
        { speaker: 'host', text: 'Disculpe, donde esta la estacion de tren?' },
        { speaker: 'participant', text: 'Siga derecho dos cuadras y gire a la izquierda.' },
        { speaker: 'host', text: 'Esta lejos caminando?' },
        { speaker: 'participant', text: 'No, son solo cinco minutos desde aqui.' },
        { speaker: 'host', text: 'Muchas gracias por su ayuda.' },
        { speaker: 'participant', text: 'De nada, buen viaje.' },
      ],
    },
  };

  const match = scripts[lesson.id] || scripts['grocery-store'];
  return {
    title: lesson.name,
    description: match.description,
    lines: match.lines,
  };
}

function safeParse(raw) {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_error) {
    return {};
  }
}

function readSessions() {
  return safeParse(window.localStorage.getItem(CO_LEARNING_STORE_KEY));
}

function writeSessions(sessions) {
  window.localStorage.setItem(CO_LEARNING_STORE_KEY, JSON.stringify(sessions));
}

function createInitialSession() {
  return {
    status: 'choosing',
    selectedLesson: null,
    script: null,
    currentLineIndex: 0,
    activeRole: 'host',
    updatedAt: new Date().toISOString(),
  };
}

export function getCoLearningSession(roomId) {
  const sessions = readSessions();
  const current = sessions[roomId];
  if (current) return current;

  const initial = createInitialSession();
  writeSessions({ ...sessions, [roomId]: initial });
  return initial;
}

function saveSession(roomId, session) {
  const sessions = readSessions();
  const next = {
    ...session,
    updatedAt: new Date().toISOString(),
  };
  writeSessions({ ...sessions, [roomId]: next });
  return next;
}

export async function fetchAvailableLessons({ roomId }) {
  try {
    const response = await fetch(
      `${PUBLIC_API_URL}/api/co-learning/lessons`,
    );
    if (!response.ok) {
      throw new Error(`Lesson request failed (${response.status})`);
    }

    const data = await response.json();
    const lessons = Array.isArray(data.lessons) ? data.lessons : [];
    if (lessons.length === 0) {
      throw new Error('No lessons returned.');
    }

    return {
      lessons: lessons.map(normalizeLesson),
      usingFallback: false,
    };
  } catch (_error) {
    return {
      lessons: FALLBACK_LESSONS,
      usingFallback: true,
    };
  }
}

export async function fetchLessonScript({ lesson, roomId }) {
  try {
    const response = await fetch(
      `${PUBLIC_API_URL}/api/co-learning/lessons/${encodeURIComponent(lesson.id)}/script`,
    );
    if (!response.ok) {
      throw new Error(`Script request failed (${response.status})`);
    }

    const data = await response.json();
    const lines = Array.isArray(data.lines) ? data.lines : [];
    if (lines.length === 0) {
      throw new Error('Script has no lines.');
    }

    return {
      title: data.title || lesson.name,
      description: data.description || '',
      lines: lines.map((line, index) => ({
        speaker: line.speaker === 'participant' ? 'participant' : index % 2 === 0 ? 'host' : 'participant',
        text: line.text || line.line || '',
      })),
    };
  } catch (_error) {
    return fallbackScriptByLesson(lesson);
  }
}

export function chooseLessonForSession({ roomId, lesson, script }) {
  const activeRole = script.lines[0]?.speaker || 'host';
  return saveSession(roomId, {
    status: 'learning',
    selectedLesson: lesson,
    script,
    currentLineIndex: 0,
    activeRole,
  });
}

export function advanceCoLearningTurn(roomId) {
  const session = getCoLearningSession(roomId);
  if (session.status !== 'learning' || !session.script?.lines?.length) return session;

  const nextIndex = session.currentLineIndex + 1;
  if (nextIndex >= session.script.lines.length) {
    return saveSession(roomId, {
      ...session,
      status: 'finished',
      currentLineIndex: session.script.lines.length - 1,
    });
  }

  return saveSession(roomId, {
    ...session,
    currentLineIndex: nextIndex,
    activeRole: session.script.lines[nextIndex]?.speaker || 'host',
  });
}

export function resetCoLearningToChoosing(roomId) {
  return saveSession(roomId, createInitialSession());
}

export function clearCoLearningSession(roomId) {
  const sessions = readSessions();
  if (!sessions[roomId]) return;
  delete sessions[roomId];
  writeSessions(sessions);
}

// socket funcs
export function emitSetLesson({ sessionCode, script }) {
  socket.emit('setLesson', [sessionCode, script]);
}

export function emitNextLine({ sessionCode }) {
  console.log('emit next line: ' + sessionCode)
  socket.emit('nextLine', sessionCode );
}

export function emitFinishLesson({ sessionCode }) {
  socket.emit('finishLesson',  sessionCode);
}

export function emitEndLesson(sessionCode) {
  console.log("emit end lesson: " + sessionCode)
  socket.emit('endLesson', sessionCode)
}