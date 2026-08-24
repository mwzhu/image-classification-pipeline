import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Listing } from '@house-listings/services';

function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(price);
}

interface Props {
  listing: Listing;
  imageSrc?: string;
}

export function ListingCard({ listing, imageSrc }: Props) {
  return (
    <Link href={`/listings/${listing.mls_id}`}>
      <Card className="cursor-pointer overflow-hidden transition-shadow hover:shadow-md">
        <div className="relative aspect-[4/3] w-full bg-muted flex items-center justify-center">
          {imageSrc ? (
            <img
              src={imageSrc}
              alt={`${listing.address} listing photo`}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-sm text-muted-foreground">No photo</span>
          )}
          {listing.status === 'pending' && (
            <Badge
              variant="outline"
              className="absolute bottom-3 right-3 text-xs rounded-full bg-amber-50 border-amber-400 text-amber-700 shadow-sm"
            >
              Pending
            </Badge>
          )}
        </div>
        <CardContent className="p-4">
          <p className="font-semibold text-foreground truncate">{listing.address}</p>
          <p className="text-sm text-muted-foreground truncate">
            {listing.neighborhood}, {listing.city}
          </p>
          <p className="mt-2 text-lg font-bold text-foreground">
            {formatPrice(listing.price)}
          </p>
          <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <span>{listing.beds} bd</span>
            <span>·</span>
            <span>{listing.baths} ba</span>
            <span>·</span>
            <span>{listing.sqft.toLocaleString()} sqft</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
