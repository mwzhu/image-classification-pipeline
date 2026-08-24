import { listingsRepository, ListingsRepository } from './repository';
import type { Listing, ListingUpsertData } from './types';

export class ListingsService {
  constructor(
    private readonly repo: ListingsRepository = listingsRepository,
  ) {}

  getById(mlsId: string): Listing | undefined {
    return this.repo.getById(mlsId);
  }

  getByIdOrThrow(mlsId: string): Listing {
    const listing = this.getById(mlsId);
    if (!listing) throw new Error(`Listing with mls_id ${mlsId} not found`);
    return listing;
  }

  getAll(): Listing[] {
    return this.repo.getAll();
  }

  upsert(data: ListingUpsertData): Listing {
    const now = new Date().toISOString();
    return this.repo.upsert({
      ...data,
      synced_at: now,
    });
  }
}

export const listingsService = new ListingsService();
