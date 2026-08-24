import { sqliteTable, text, integer, real, primaryKey } from 'drizzle-orm/sqlite-core';

export const ROOM_TYPES = [
  'exterior',
  'kitchen',
  'living_room',
  'bedroom',
  'dining_room',
  'bathroom',
  'other',
] as const;

export type RoomType = (typeof ROOM_TYPES)[number];

export const CLASSIFICATION_STATUSES = ['pending', 'completed', 'failed'] as const;

export type ClassificationStatus = (typeof CLASSIFICATION_STATUSES)[number];

export const listings = sqliteTable('listings', {
  mls_id: text('mls_id').primaryKey(),
  status: text('status').notNull(),
  address: text('address').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  zip: text('zip').notNull(),
  neighborhood: text('neighborhood').notNull(),
  price: integer('price').notNull(),
  beds: integer('beds').notNull(),
  baths: real('baths').notNull(),
  sqft: integer('sqft').notNull(),
  lot_sqft: integer('lot_sqft'),
  year_built: integer('year_built').notNull(),
  property_type: text('property_type').notNull(),
  description: text('description').notNull(),
  listed_at: text('listed_at').notNull(),
  updated_at: text('updated_at').notNull(),
  synced_at: text('synced_at').notNull(),
});

export const listingImages = sqliteTable(
  'listing_images',
  {
    listing_id: text('listing_id')
      .notNull()
      .references(() => listings.mls_id, { onDelete: 'cascade' }),
    mls_image_id: text('mls_image_id').notNull(),
    blob_id: text('blob_id'),
    sort_order: integer('sort_order').notNull(),
    room_type: text('room_type', { enum: ROOM_TYPES }),
    classification_status: text('classification_status', {
      enum: CLASSIFICATION_STATUSES,
    }).notNull(),
    classification_error: text('classification_error'),
    classification_model: text('classification_model'),
    prompt_version: text('prompt_version'),
    classified_at: text('classified_at'),
    created_at: text('created_at').notNull(),
    updated_at: text('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.listing_id, table.mls_image_id] }),
  ],
);

export type Listing = typeof listings.$inferSelect;
export type NewListing = typeof listings.$inferInsert;
export type ListingImage = typeof listingImages.$inferSelect;
export type NewListingImage = typeof listingImages.$inferInsert;
