import { PUBLIC_API_URL } from '../../config/api';

export async function getLoteriaLobbyStatus() {
  const response = await fetch(`${PUBLIC_API_URL}/loteria/lobby`);

  if (!response.ok) {
    throw new Error(`Loteria lobby request failed (${response.status})`);
  }

  return response.json();
}
