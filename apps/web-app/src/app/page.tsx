import { listingImagesService, listingsService } from '@house-listings/services';
import { ListingCard } from '@/components/listing-card/ListingCard';
import { getListingImageUrl } from '@/lib/listing-images';

export const dynamic = 'force-dynamic';

export default function ListingsPage() {
  const listings = listingsService.getAll();

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Listings</h1>
        <p className="mt-1 text-muted-foreground">
          {listings.length} propert{listings.length !== 1 ? 'ies' : 'y'} available
        </p>
      </div>

      {listings.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-12 text-center">
          <p className="text-muted-foreground">
            No listings yet. The worker is syncing from the MLS API — check back soon.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {listings.map((listing) => (
            <ListingCard
              key={listing.mls_id}
              listing={listing}
              imageSrc={getFirstImageUrl(listing.mls_id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function getFirstImageUrl(listingId: string): string | undefined {
  const image = listingImagesService.getFirstAvailableForListing(listingId);
  return image
    ? getListingImageUrl(image.listing_id, image.mls_image_id)
    : undefined;
}
