import type { Listing } from '@house-listings/services';

interface Props {
  listing: Listing;
}

export function KeyStats({ listing }: Props) {
  const stats = [
    { label: 'Beds', value: listing.beds },
    { label: 'Baths', value: listing.baths },
    { label: 'Sqft', value: listing.sqft.toLocaleString() },
    { label: 'Lot Sqft', value: listing.lot_sqft?.toLocaleString() ?? '—' },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 mb-8">
      {stats.map(({ label, value }) => (
        <div key={label} className="rounded-lg border border-border p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
          <p className="mt-1 text-xl font-semibold text-foreground">{value}</p>
        </div>
      ))}
    </div>
  );
}
