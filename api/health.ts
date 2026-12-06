import { handleHealth } from '../server/handlers/health';
import { createVercelHandler } from '../server/vercelAdapter';

export default createVercelHandler(handleHealth);
