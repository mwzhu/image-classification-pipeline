import { db, listings } from '@house-listings/db';
import { eq } from 'drizzle-orm';
import type { Listing, NewListing } from './types';

export class ListingsRepository {
  getById(mlsId: string): Listing | undefined {
    return db.select().from(listings).where(eq(listings.mls_id, mlsId)).get();
  }

  getAll(): Listing[] {
    return db.select().from(listings).all();
  }

  upsert(data: NewListing): Listing {
    return db
      .insert(listings)
      .values(data)
      .onConflictDoUpdate({
        target: listings.mls_id,
        set: {
          status: data.status,
          address: data.address,
          city: data.city,
          state: data.state,
          zip: data.zip,
          neighborhood: data.neighborhood,
          price: data.price,
          beds: data.beds,
          baths: data.baths,
          sqft: data.sqft,
          lot_sqft: data.lot_sqft,
          year_built: data.year_built,
          property_type: data.property_type,
          description: data.description,
          listed_at: data.listed_at,
          updated_at: data.updated_at,
          synced_at: data.synced_at,
        },
      })
      .returning()
      .get()!;
  }
}

export const listingsRepository = new ListingsRepository();
