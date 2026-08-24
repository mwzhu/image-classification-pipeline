import { createLogger } from '@house-listings/logger';
import { listingsService } from '@house-listings/services';
import { mlsApi } from '../../mls-api';
import { enqueueImageJob } from '../image-queue';
import type { Job } from '../queue';

interface ListingJobData {
  mls_id: string;
}

const log = createLogger('listing-processor');

export async function processListingJob(job: Job<ListingJobData>): Promise<void> {
  const { mls_id } = job.data;
  log.log(`Fetching listing ${mls_id}...`);

  const listing = await mlsApi.getListing(mls_id);

  listingsService.upsert({
    mls_id: listing.mls_id,
    status: listing.status,
    address: listing.address,
    city: listing.city,
    state: listing.state,
    zip: listing.zip,
    neighborhood: listing.neighborhood,
    price: listing.price,
    beds: listing.beds,
    baths: listing.baths,
    sqft: listing.sqft,
    lot_sqft: listing.lot_sqft,
    year_built: listing.year_built,
    property_type: listing.property_type,
    description: listing.description,
    listed_at: listing.listed_at,
    updated_at: listing.updated_at,
  });

  log.log(`Upserted: ${listing.address}`);

  const imageIds = await mlsApi.getListingImageIds(mls_id);
  for (const [sortOrder, imageId] of imageIds.entries()) {
    await enqueueImageJob({
      listingId: mls_id,
      imageId,
      sortOrder,
    });
  }

  log.log(`Queued ${imageIds.length} images for ${mls_id}`);
}
