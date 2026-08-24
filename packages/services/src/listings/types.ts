import type { Listing, NewListing } from '@house-listings/db';

export type { Listing, NewListing };

export type ListingUpsertData = {
  mls_id: string;
  status: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  neighborhood: string;
  price: number;
  beds: number;
  baths: number;
  sqft: number;
  lot_sqft: number | null;
  year_built: number;
  property_type: string;
  description: string;
  listed_at: string;
  updated_at: string;
};
