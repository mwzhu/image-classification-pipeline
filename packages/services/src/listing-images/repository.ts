import { db, listingImages } from '@house-listings/db';
import { and, asc, eq, isNotNull } from 'drizzle-orm';
import type {
  ListingImage,
  NewListingImage,
  RoomType,
} from './types';

interface CompletionUpdate {
  listingId: string;
  imageId: string;
  blobId: string;
  roomType: RoomType;
  classificationModel: string;
  promptVersion: string;
  classifiedAt: string;
  updatedAt: string;
}

interface FailureUpdate {
  listingId: string;
  imageId: string;
  error: string;
  blobId?: string;
  updatedAt: string;
}

export class ListingImagesRepository {
  getById(listingId: string, imageId: string): ListingImage | undefined {
    return db
      .select()
      .from(listingImages)
      .where(
        and(
          eq(listingImages.listing_id, listingId),
          eq(listingImages.mls_image_id, imageId),
        ),
      )
      .get();
  }

  getOrderedForListing(listingId: string): ListingImage[] {
    return db
      .select()
      .from(listingImages)
      .where(eq(listingImages.listing_id, listingId))
      .orderBy(asc(listingImages.sort_order), asc(listingImages.mls_image_id))
      .all();
  }

  getOrderedAvailableForListing(listingId: string): ListingImage[] {
    return db
      .select()
      .from(listingImages)
      .where(
        and(
          eq(listingImages.listing_id, listingId),
          isNotNull(listingImages.blob_id),
        ),
      )
      .orderBy(asc(listingImages.sort_order), asc(listingImages.mls_image_id))
      .all();
  }

  getFirstAvailableForListing(listingId: string): ListingImage | undefined {
    return db
      .select()
      .from(listingImages)
      .where(
        and(
          eq(listingImages.listing_id, listingId),
          isNotNull(listingImages.blob_id),
        ),
      )
      .orderBy(asc(listingImages.sort_order), asc(listingImages.mls_image_id))
      .limit(1)
      .get();
  }

  upsertPending(data: NewListingImage): ListingImage {
    return db
      .insert(listingImages)
      .values(data)
      .onConflictDoUpdate({
        target: [listingImages.listing_id, listingImages.mls_image_id],
        // A repeated MLS poll may change ordering, but must not erase a completed
        // classification or its blob before the processor can perform its no-op check.
        set: {
          sort_order: data.sort_order,
          updated_at: data.updated_at,
        },
      })
      .returning()
      .get()!;
  }

  markCompleted(data: CompletionUpdate): ListingImage | undefined {
    return db
      .update(listingImages)
      .set({
        blob_id: data.blobId,
        room_type: data.roomType,
        classification_status: 'completed',
        classification_error: null,
        classification_model: data.classificationModel,
        prompt_version: data.promptVersion,
        classified_at: data.classifiedAt,
        updated_at: data.updatedAt,
      })
      .where(
        and(
          eq(listingImages.listing_id, data.listingId),
          eq(listingImages.mls_image_id, data.imageId),
        ),
      )
      .returning()
      .get();
  }

  markFailed(data: FailureUpdate): ListingImage | undefined {
    return db
      .update(listingImages)
      .set({
        ...(data.blobId === undefined ? {} : { blob_id: data.blobId }),
        classification_status: 'failed',
        classification_error: data.error,
        updated_at: data.updatedAt,
      })
      .where(
        and(
          eq(listingImages.listing_id, data.listingId),
          eq(listingImages.mls_image_id, data.imageId),
        ),
      )
      .returning()
      .get();
  }
}

export const listingImagesRepository = new ListingImagesRepository();
