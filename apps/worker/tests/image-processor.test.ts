import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { ListingImage } from '@house-listings/services';
import {
  processImageJob,
  type ImageProcessorDependencies,
} from '../src/queue/processors/image-processor';
import type { ImageJobData } from '../src/queue/image-queue';
import type { Job } from '../src/queue/queue';

const job: Job<ImageJobData> = {
  id: 'job-1',
  name: 'classify',
  data: {
    listingId: 'listing-1',
    imageId: 'image-1',
    sortOrder: 0,
  },
  attemptsMade: 1,
};

function image(overrides: Partial<ListingImage> = {}): ListingImage {
  return {
    listing_id: job.data.listingId,
    mls_image_id: job.data.imageId,
    blob_id: null,
    sort_order: job.data.sortOrder,
    room_type: null,
    classification_status: 'pending',
    classification_error: null,
    classification_model: null,
    prompt_version: null,
    classified_at: null,
    created_at: '2026-08-24T00:00:00.000Z',
    updated_at: '2026-08-24T00:00:00.000Z',
    ...overrides,
  };
}

function dependencies(
  current: ListingImage,
  overrides: Partial<ImageProcessorDependencies> = {},
): ImageProcessorDependencies {
  return {
    images: {
      getById: () => current,
      recordCompleted: () => current,
      recordFailed: () => current,
    },
    mls: {
      getListingImage: async () => Buffer.from('mls image'),
    },
    blobs: {
      put: async () => 'blob-1',
      get: async () => ({
        data: Buffer.from('stored image'),
        mimeType: 'image/jpeg',
      }),
    },
    classifier: {
      model: 'vision-model',
      classifyImage: async () => ({ roomType: 'kitchen' }),
    },
    promptVersion: 'v1',
    ...overrides,
  };
}

describe('processImageJob', () => {
  it('does no work for a completed image on the current prompt version', async () => {
    let downloaded = false;
    let classified = false;
    const deps = dependencies(
      image({
        blob_id: 'blob-1',
        classification_status: 'completed',
        prompt_version: 'v1',
      }),
      {
        mls: {
          getListingImage: async () => {
            downloaded = true;
            return Buffer.alloc(0);
          },
        },
        classifier: {
          model: 'vision-model',
          classifyImage: async () => {
            classified = true;
            return { roomType: 'other' };
          },
        },
      },
    );

    await processImageJob(job, deps);

    assert.equal(downloaded, false);
    assert.equal(classified, false);
  });

  it('downloads, stores, classifies, and completes a new image', async () => {
    const downloaded = Buffer.from('downloaded image');
    let stored: Buffer | undefined;
    let completed:
      | Parameters<
          ImageProcessorDependencies['images']['recordCompleted']
        >[0]
      | undefined;
    const deps = dependencies(image(), {
      mls: {
        getListingImage: async () => downloaded,
      },
      blobs: {
        put: async (data, mimeType) => {
          assert.equal(mimeType, 'image/jpeg');
          stored = data;
          return 'new-blob';
        },
        get: async () => {
          throw new Error('existing blob should not be read');
        },
      },
      images: {
        getById: () => image(),
        recordCompleted: (data) => {
          completed = data;
          return image();
        },
        recordFailed: () => {
          throw new Error('job should not fail');
        },
      },
    });

    await processImageJob(job, deps);

    assert.equal(stored, downloaded);
    assert.deepEqual(completed, {
      listingId: 'listing-1',
      imageId: 'image-1',
      blobId: 'new-blob',
      roomType: 'kitchen',
      classificationModel: 'vision-model',
      promptVersion: 'v1',
    });
  });

  it('reuses a preserved blob and records a classification failure', async () => {
    let downloaded = false;
    let failed:
      | Parameters<ImageProcessorDependencies['images']['recordFailed']>[0]
      | undefined;
    const current = image({
      blob_id: 'existing-blob',
      classification_status: 'failed',
    });
    const deps = dependencies(current, {
      mls: {
        getListingImage: async () => {
          downloaded = true;
          return Buffer.alloc(0);
        },
      },
      classifier: {
        model: 'vision-model',
        classifyImage: async () => {
          throw new Error('provider unavailable');
        },
      },
      images: {
        getById: () => current,
        recordCompleted: () => {
          throw new Error('job should not complete');
        },
        recordFailed: (data) => {
          failed = data;
          return current;
        },
      },
    });

    await assert.rejects(
      processImageJob(job, deps),
      /provider unavailable/,
    );

    assert.equal(downloaded, false);
    assert.deepEqual(failed, {
      listingId: 'listing-1',
      imageId: 'image-1',
      error: 'provider unavailable',
      blobId: 'existing-blob',
    });
  });
});
