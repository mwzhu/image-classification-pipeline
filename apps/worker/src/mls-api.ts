import { MlsApiClient } from '@house-listings/mls-api';
import { config } from './config';

export const mlsApi = new MlsApiClient(config.mlsApiUrl, config.mlsApiKey);
