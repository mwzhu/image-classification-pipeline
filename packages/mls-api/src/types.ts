export interface ListingPreview {
  mls_id: string;
}

export interface Listing {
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
}

export interface ListingsResponse {
  listings: ListingPreview[];
}

export interface ListingResponse {
  listing: Listing;
}

export interface ListingImagesResponse {
  imageIds: string[];
}
