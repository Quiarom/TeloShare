import { handleFileUpload } from '../../../server/backends/filesystem';
import { createVercelHandler } from '../../../server/vercelAdapter';

export default createVercelHandler(handleFileUpload);
