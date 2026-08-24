import * as dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const config = {
  mlsApiUrl: process.env.MLS_API_URL ?? 'http://localhost:3004',
  mlsApiKey: process.env.MLS_API_KEY ?? '',
  pollIntervalMs: 60_000,
};
