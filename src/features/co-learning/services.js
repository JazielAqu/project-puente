import { PUBLIC_API_URL } from '../../config/api';

export async function getLessonSessionStatus() {
  const response = await fetch(`${PUBLIC_API_URL}/co-learning/session`);

  if (!response.ok) {
    throw new Error(`Co-learning session request failed (${response.status})`);
  }

  return response.json();
}
