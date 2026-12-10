import { handleAuthLogout } from '../../server/handlers/auth';
import { createVercelHandler } from '../../server/vercelAdapter';

export default createVercelHandler(handleAuthLogout);
