import { getDropStore } from '../backends';
import { json } from '../http';

export async function handleHealth(): Promise<Response> {
  try {
    await getDropStore().countChallenges('health-check', new Date().toISOString());
    return json({ status: 'ok' });
  } catch (error) {
    console.error('health check failed', error);
    return json({ status: 'error' }, 503);
  }
}
