import { createLogger } from '@house-listings/logger';
import { listingImagesService } from '@house-listings/services';
import { processImageJob } from './processors/image-processor';
import { Queue } from './queue';

export interface ImageJobData {
  listingId: string;
  imageId: string;
  sortOrder: number;
}

const log = createLogger('images-queue');
const imagesQueue = new Queue<ImageJobData>('images');

imagesQueue.process(processImageJob);
imagesQueue.on('completed', (job) => {
  log.log(
    `Job ${job.id} completed for image ${job.data.listingId}/${job.data.imageId}`,
  );
});
imagesQueue.on('failed', (job, error) => {
  log.error(
    `Job ${job.id} failed for image ${job.data.listingId}/${job.data.imageId}:`,
    error,
  );
});

export async function enqueueImageJob(data: ImageJobData): Promise<void> {
  listingImagesService.upsertPending(data);
  await imagesQueue.add('classify', data);
}
