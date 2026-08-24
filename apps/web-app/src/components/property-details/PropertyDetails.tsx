import type { Listing } from '@house-listings/services';

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

interface Props {
  listing: Listing;
}

export function PropertyDetails({ listing }: Props) {
  const details = [
    { label: 'Property Type', value: listing.property_type },
    { label: 'Year Built', value: listing.year_built },
    { label: 'Neighborhood', value: listing.neighborhood },
    { label: 'Listed', value: formatDate(listing.listed_at) },
    { label: 'Last Updated', value: formatDate(listing.updated_at) },
  ];

  return (
    <div className="mb-8">
      <h2 className="text-lg font-semibold text-foreground mb-4">Details</h2>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm sm:grid-cols-3">
        {details.map(({ label, value }) => (
          <div key={label}>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
