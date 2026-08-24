import { createLogger } from '@house-listings/logger';
import { startListingsPoller } from './crons/listings-poller';

const log = createLogger('worker');
log.info('Starting...');
startListingsPoller();
