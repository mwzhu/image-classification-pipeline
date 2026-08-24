import blobStorage from '@house-listings/blob-storage';
import { listingImagesService } from '@house-listings/services';

interface RouteContext {
  params: Promise<{
    listingId: string;
    imageId: string;
  }>;
}

function notFound(): Response {
  return Response.json({ error: 'Image not found' }, { status: 404 });
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  const { listingId, imageId } = await params;
  const image = listingImagesService.getById(listingId, imageId);

  if (!image?.blob_id) return notFound();

  try {
    const blob = await blobStorage.get(image.blob_id);
    return new Response(new Uint8Array(blob.data), {
      headers: {
        'Cache-Control': 'public, max-age=86400',
        'Content-Length': String(blob.data.byteLength),
        'Content-Type': blob.mimeType,
      },
    });
  } catch {
    return notFound();
  }
}
