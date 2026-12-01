import { handleGetDrop } from '../../server/handlers/drops';
import { createVercelHandler } from '../../server/vercelAdapter';

export default createVercelHandler(handleGetDrop);
