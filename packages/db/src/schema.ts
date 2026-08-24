import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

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

export type Listing = typeof listings.$inferSelect;
export type NewListing = typeof listings.$inferInsert;
