import { handleAuthChallenge } from '../../server/handlers/auth';
import { createVercelHandler } from '../../server/vercelAdapter';

export default createVercelHandler(handleAuthChallenge);
