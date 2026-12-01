import { handleDropResource } from '../../server/handlers/drops';
import { createVercelHandler } from '../../server/vercelAdapter';

export default createVercelHandler(handleDropResource);
