import {
  listingImagesRepository,
  ListingImagesRepository,
} from './repository';
import type {
  CompletedListingImage,
  FailedListingImage,
  ListingImage,
  PendingListingImage,
} from './types';

export class ListingImagesService {
  constructor(
    private readonly repo: ListingImagesRepository = listingImagesRepository,
  ) {}

  getById(listingId: string, imageId: string): ListingImage | undefined {
    return this.repo.getById(listingId, imageId);
  }

  getOrderedForListing(listingId: string): ListingImage[] {
    return this.repo.getOrderedForListing(listingId);
  }

  getOrderedAvailableForListing(listingId: string): ListingImage[] {
    return this.repo.getOrderedAvailableForListing(listingId);
  }

  getFirstAvailableForListing(listingId: string): ListingImage | undefined {
    return this.repo.getFirstAvailableForListing(listingId);
  }

  upsertPending(data: PendingListingImage): ListingImage {
    const now = new Date().toISOString();
    return this.repo.upsertPending({
      listing_id: data.listingId,
      mls_image_id: data.imageId,
      sort_order: data.sortOrder,
      classification_status: 'pending',
      created_at: now,
      updated_at: now,
    });
  }

  recordCompleted(data: CompletedListingImage): ListingImage {
    const now = new Date().toISOString();
    const image = this.repo.markCompleted({
      ...data,
      classifiedAt: now,
      updatedAt: now,
    });
    return this.requireImage(image, data.listingId, data.imageId);
  }

  recordFailed(data: FailedListingImage): ListingImage {
    const image = this.repo.markFailed({
      ...data,
      updatedAt: new Date().toISOString(),
    });
    return this.requireImage(image, data.listingId, data.imageId);
  }

  private requireImage(
    image: ListingImage | undefined,
    listingId: string,
    imageId: string,
  ): ListingImage {
    if (!image) {
      throw new Error(`Image ${imageId} for listing ${listingId} not found`);
    }
    return image;
  }
}

export const listingImagesService = new ListingImagesService();
