import { notFound } from 'next/navigation';
import { listingImagesService, listingsService } from '@house-listings/services';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ImageGallery, type ListingPhoto } from '@/components/image-gallery';
import { KeyStats } from '@/components/key-stats/KeyStats';
import { PropertyDetails } from '@/components/property-details/PropertyDetails';
import { getListingImageUrl } from '@/lib/listing-images';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(price);
}

export default async function ListingDetailPage({ params }: Props) {
  const { id } = await params;
  const listing = listingsService.getById(id);
  if (!listing) notFound();

  const photos: ListingPhoto[] = listingImagesService
    .getOrderedAvailableForListing(listing.mls_id)
    .map((image) => ({
      id: image.mls_image_id,
      src: getListingImageUrl(image.listing_id, image.mls_image_id),
      sortOrder: image.sort_order,
      roomType: image.room_type,
      alt: `${listing.address} listing photo`,
    }));

  return (
    <div className="p-8 max-w-4xl">
      <ImageGallery key={listing.mls_id} photos={photos} className="mb-8" />

      {/* Header */}
      <div className="mb-2 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">{listing.address}</h1>
          <p className="mt-1 text-muted-foreground">
            {listing.neighborhood}, {listing.city}, {listing.state} {listing.zip}
          </p>
        </div>
        {listing.status === 'pending' && (
          <Badge variant="outline" className="shrink-0 rounded-full bg-amber-50 border-amber-400 text-amber-700">
            Pending
          </Badge>
        )}
      </div>

      <p className="text-3xl font-bold text-foreground mb-6">{formatPrice(listing.price)}</p>

      <Separator className="mb-6" />
      <KeyStats listing={listing} />
      <PropertyDetails listing={listing} />
      <Separator className="mb-6" />

      {/* Description */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-3">About this home</h2>
        <p className="text-muted-foreground leading-relaxed">{listing.description}</p>
      </div>
    </div>
  );
}
