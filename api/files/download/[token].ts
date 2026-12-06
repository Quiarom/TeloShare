import { handleFileDownload } from '../../../server/backends/filesystem';
import { createVercelHandler } from '../../../server/vercelAdapter';

export default createVercelHandler(handleFileDownload);
