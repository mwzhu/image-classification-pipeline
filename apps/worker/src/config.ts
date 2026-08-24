import * as dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const config = {
  mlsApiUrl: process.env.MLS_API_URL ?? 'http://localhost:3004',
  mlsApiKey: process.env.MLS_API_KEY ?? '',
  openRouterApiKey: process.env.OPENROUTER_API_KEY ?? '',
  openRouterModel: process.env.OPENROUTER_MODEL ?? 'openai/gpt-4o-mini',
  photoClassificationPromptVersion:
    process.env.PHOTO_CLASSIFICATION_PROMPT_VERSION ?? 'v1',
  pollIntervalMs: 60_000,
};
