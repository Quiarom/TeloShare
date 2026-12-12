import { handleCleanupExpired } from '../../server/handlers/cleanup';
import { createVercelHandler } from '../../server/vercelAdapter';

export default createVercelHandler(handleCleanupExpired);
