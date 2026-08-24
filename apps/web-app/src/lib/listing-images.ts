export function getListingImageUrl(listingId: string, imageId: string): string {
  return `/api/listings/${encodeURIComponent(listingId)}/images/${encodeURIComponent(imageId)}`;
}
