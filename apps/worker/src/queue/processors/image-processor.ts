import blobStorage from '@house-listings/blob-storage';
import {
  OpenRouterVisionClient,
  type ClassificationResult,
} from '@house-listings/llm-client';
import { createLogger } from '@house-listings/logger';
import {
  listingImagesService,
  type ListingImage,
} from '@house-listings/services';
import { config } from '../../config';
import { mlsApi } from '../../mls-api';
import type { ImageJobData } from '../image-queue';
import type { Job } from '../queue';

const IMAGE_MIME_TYPE = 'image/jpeg';
const log = createLogger('image-processor');

interface ImageRepository {
  getById(listingId: string, imageId: string): ListingImage | undefined;
  recordCompleted(data: {
    listingId: string;
    imageId: string;
    blobId: string;
    roomType: ClassificationResult['roomType'];
    classificationModel: string;
    promptVersion: string;
  }): ListingImage;
  recordFailed(data: {
    listingId: string;
    imageId: string;
    error: string;
    blobId?: string;
  }): ListingImage;
}

interface ImageProcessorDependencies {
  images: ImageRepository;
  mls: {
    getListingImage(listingId: string, imageId: string): Promise<Buffer>;
  };
  blobs: {
    put(blob: Buffer, mimeType: string): Promise<string>;
    get(id: string): Promise<{ data: Buffer; mimeType: string }>;
  };
  classifier: {
    readonly model: string;
    classifyImage(
      image: Buffer,
      mimeType?: string,
    ): Promise<ClassificationResult>;
  };
  promptVersion: string;
}

let classifier: OpenRouterVisionClient | undefined;

function getClassifier(): OpenRouterVisionClient {
  classifier ??= new OpenRouterVisionClient({
    apiKey: config.openRouterApiKey,
    model: config.openRouterModel,
  });
  return classifier;
}

const defaultClassifier: ImageProcessorDependencies['classifier'] = {
  model: config.openRouterModel,
  classifyImage: (image, mimeType) =>
    getClassifier().classifyImage(image, mimeType),
};

function defaultDependencies(): ImageProcessorDependencies {
  return {
    images: listingImagesService,
    mls: mlsApi,
    blobs: blobStorage,
    classifier: defaultClassifier,
    promptVersion: config.photoClassificationPromptVersion,
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function processImageJob(
  job: Job<ImageJobData>,
  dependencies: ImageProcessorDependencies = defaultDependencies(),
): Promise<void> {
  const { listingId, imageId } = job.data;
  const existing = dependencies.images.getById(listingId, imageId);

  if (!existing) {
    throw new Error(`Image ${imageId} for listing ${listingId} was not staged`);
  }

  if (
    existing.blob_id &&
    existing.classification_status === 'completed' &&
    existing.prompt_version === dependencies.promptVersion
  ) {
    log.log(`Skipping current classification for ${listingId}/${imageId}`);
    return;
  }

  let blobId = existing.blob_id ?? undefined;

  try {
    let image: Buffer;
    let mimeType: string;

    if (blobId) {
      try {
        const stored = await dependencies.blobs.get(blobId);
        image = stored.data;
        mimeType = stored.mimeType;
      } catch {
        log.log(
          `Stored blob missing for ${listingId}/${imageId}; downloading again`,
        );
        image = await dependencies.mls.getListingImage(listingId, imageId);
        mimeType = IMAGE_MIME_TYPE;
        blobId = await dependencies.blobs.put(image, mimeType);
      }
    } else {
      image = await dependencies.mls.getListingImage(listingId, imageId);
      mimeType = IMAGE_MIME_TYPE;
      blobId = await dependencies.blobs.put(image, mimeType);
    }

    const result = await dependencies.classifier.classifyImage(image, mimeType);
    dependencies.images.recordCompleted({
      listingId,
      imageId,
      blobId,
      roomType: result.roomType,
      classificationModel: dependencies.classifier.model,
      promptVersion: dependencies.promptVersion,
    });

    log.log(`Classified ${listingId}/${imageId} as ${result.roomType}`);
  } catch (error) {
    const message = errorMessage(error);
    dependencies.images.recordFailed({
      listingId,
      imageId,
      error: message,
      ...(blobId ? { blobId } : {}),
    });
    log.error(`Failed to process ${listingId}/${imageId}: ${message}`);
    throw error;
  }
}

export type { ImageProcessorDependencies };
