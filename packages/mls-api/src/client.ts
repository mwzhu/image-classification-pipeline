import type {
  Listing,
  ListingPreview,
  ListingsResponse,
  ListingResponse,
  ListingImagesResponse,
} from "./types";

export class MlsApiClient {
  constructor(
    private readonly baseUrl: string,
    private readonly apiKey: string,
  ) {}

  private async request(path: string): Promise<Response> {
    console.log(`${this.baseUrl}${path}`);
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: { "x-api-key": this.apiKey },
    });
    if (!res.ok) {
      throw new Error(`MlsApi ${path} → ${res.status} ${res.statusText}`);
    }
    return res;
  }

  private async get<T>(path: string): Promise<T> {
    const res = await this.request(path);
    return res.json() as Promise<T>;
  }

  async listListings(): Promise<ListingPreview[]> {
    const data = await this.get<ListingsResponse>("/api/listings");
    return data.listings;
  }

  async getListing(id: string): Promise<Listing> {
    const data = await this.get<ListingResponse>(
      `/api/listings/${encodeURIComponent(id)}`,
    );
    return data.listing;
  }

  async getListingImageIds(listingId: string): Promise<string[]> {
    const data = await this.get<ListingImagesResponse>(
      `/api/listings/${encodeURIComponent(listingId)}/images`,
    );
    return data.imageIds;
  }

  async getListingImage(listingId: string, imageId: string): Promise<Buffer> {
    const res = await this.request(
      `/api/listings/${encodeURIComponent(listingId)}/images/${encodeURIComponent(imageId)}`,
    );
    return Buffer.from(await res.arrayBuffer());
  }
}
