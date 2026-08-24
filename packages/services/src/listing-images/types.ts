import type {
  ClassificationStatus,
  ListingImage,
  NewListingImage,
  RoomType,
} from '@house-listings/db';

export type {
  ClassificationStatus,
  ListingImage,
  NewListingImage,
  RoomType,
};

export interface ListingImageKey {
  listingId: string;
  imageId: string;
}

export interface PendingListingImage extends ListingImageKey {
  sortOrder: number;
}

export interface CompletedListingImage extends ListingImageKey {
  blobId: string;
  roomType: RoomType;
  classificationModel: string;
  promptVersion: string;
}

export interface FailedListingImage extends ListingImageKey {
  error: string;
  blobId?: string;
}
