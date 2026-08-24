# Listing Photo Ingestion and Classification

## Summary

Ingest listing photos from the MLS during the existing background sync, store the image bytes locally, classify each photo into one primary room type with a vision-capable LLM, and display an ordered, filterable gallery on listing cards and detail pages.

The initial room taxonomy is `exterior`, `kitchen`, `living_room`, `bedroom`, `dining_room`, `bathroom`, and `other`. `other` is the fallback for ambiguous or unsupported scenes.

## Data Model

Add a `listing_images` table:

| Column | Type | Description |
| --- | --- | --- |
| `listing_id` | text, foreign key | References `listings.mls_id`. |
| `mls_image_id` | text | Image identifier returned by the MLS. |
| `blob_id` | text, nullable | Identifier returned by `blob-storage`; null until downloaded. |
| `sort_order` | integer | Original position in the MLS image ID response. |
| `room_type` | text, nullable | Primary room label; null until classification succeeds. |
| `classification_status` | text | `pending`, `completed`, or `failed`. |
| `classification_error` | text, nullable | Most recent processing error for diagnostics. |
| `classification_model` | text, nullable | Model used for the completed classification. |
| `prompt_version` | text, nullable | Prompt version used for the completed classification. |
| `classified_at` | text, nullable | Classification completion time. |
| `created_at` | text | Record creation time. |
| `updated_at` | text | Last processing time. |

Use `(listing_id, mls_image_id)` as a composite primary key. This makes repeated MLS polls idempotent without assuming image IDs are globally unique.

Image bytes remain outside SQLite in the existing blob store. The database stores only the blob identifier and classification metadata.

## Processing Flow

1. The listings poller enqueues the existing listing ingestion job.
2. The listing processor fetches and upserts the listing, then requests its ordered MLS image IDs.
3. It upserts a pending `listing_images` row and enqueues one image job for each image:

   ```ts
   {
     listingId: string;
     imageId: string;
     sortOrder: number;
   }
   ```

4. The image processor checks the existing row. If it already has a blob and a completed classification for the current prompt version, it exits successfully.
5. Otherwise, it downloads the JPG from the MLS, writes it to blob storage, and sends it to the LLM classifier.
6. On success, it persists the primary room type, model, prompt version, and completion timestamp.
7. On failure, it preserves any downloaded blob, marks the row `failed`, and stores the error. A later poll can enqueue the job again.

The first implementation extends the existing process-local queue. Jobs are independently retryable and idempotent, but do not survive a worker restart; a durable queue is a future production enhancement.

## Package Changes

### `packages/mls-api`

Add methods to fetch the image ID list and an individual image buffer. The client remains responsible only for MLS authentication, HTTP status validation, and response decoding.

### `packages/llm-client`

Create a small OpenRouter client that accepts an image buffer and returns a validated `RoomType`:

```ts
type RoomType =
  | 'exterior'
  | 'kitchen'
  | 'living_room'
  | 'bedroom'
  | 'dining_room'
  | 'bathroom'
  | 'other';

type ClassificationResult = {
  roomType: RoomType;
};
```

Send one image per request as a base64 data URL. The prompt must require exactly one value from the closed taxonomy and use structured JSON output. Validate the response at runtime; invalid output is a failed job rather than an arbitrary database value. Read the model from `OPENROUTER_MODEL` so it can change without code changes.

### `packages/services`

Add image repository/service operations to upsert pending images, record processing results, get ordered images for a listing, and select the first available image for listing cards.

### `apps/worker/src/queue`

Add an image queue and image processor. The processor owns download, blob storage, LLM classification, and status updates. Keep one image per job so failures and retries are isolated.

### `apps/web-app`

Add a route such as `/api/listings/[listingId]/images/[imageId]` that resolves the database record, reads the blob, and returns the bytes with the stored MIME type.

The listing detail server component loads ordered image metadata and passes it to a client-side `ImageGallery`. The gallery:

- Defaults to the `All` filter.
- Shows filter buttons and counts for room types present in the listing.
- Filters the photo collection immediately when a room-type button is clicked.
- Resets the carousel to the first matching photo after a filter change.
- Preserves MLS `sort_order` within every filtered view.
- Shows the current filtered position and total, and supports previous/next navigation.
- Displays `other` photos under `All`; an `Other` button appears when those photos are present.
- Falls back to the existing placeholder when no image is available.

Listing cards display the first successfully downloaded image by `sort_order` and otherwise retain their current placeholder.

## Implementation Order and Parallelization

First agree on the shared `RoomType` values and the photo data shape passed to the frontend. After that, the LLM client, API changes, and fixture-based frontend UI can start in parallel. Queue integration and final frontend wiring depend on those foundations.

| Task | Work | Depends on | Parallelization |
| --- | --- | --- | --- |
| **LLM client** | Create `packages/llm-client`; send one image per OpenRouter request; require and validate one structured room label; cover valid, invalid, and provider-error responses. | Shared `RoomType` contract only. | Can run in parallel with API changes and fixture-based frontend work. |
| **API changes** | Add MLS image-list and image-download methods; add the `listing_images` schema and repository/service operations; add the web route that streams a stored image blob. | Shared room/photo contracts only. | Can run in parallel with the LLM client and fixture-based frontend work. |
| **Queue job logic** | Enqueue one job per MLS image; download and store the image; invoke the LLM client; persist classification status and room type; make repeat processing idempotent. | Requires the LLM client plus the MLS client, database schema, and image service operations from API changes. | Starts after those dependencies are ready. It can run in parallel with final frontend work once the image route and frontend data contract are available. |
| **Frontend photos and filters** | Display listing-card photos; build the detail carousel; show `All` and room-type filters with counts; filter immediately on click; reset the carousel after a filter change; preserve MLS ordering and empty placeholders. | The UI can start with fixture data after the photo contract is agreed. Final data wiring requires image service reads and the image-content route from API changes. | Fixture-based UI work can run in parallel with the LLM client and API changes. Final wiring can run in parallel with queue integration. |

Recommended execution sequence:

1. Agree on the shared room-type and photo contracts.
2. Run the LLM client, API changes, and fixture-based frontend UI in parallel.
3. Run queue integration and final frontend data wiring in parallel once their respective dependencies are available.
4. Perform end-to-end verification after the queue is producing stored, classified images and the frontend is connected to them.

## Failure Handling and Observability

- MLS, blob-storage, and LLM errors are logged with listing and image IDs.
- Failed jobs do not prevent other images for the listing from completing.
- Only rows with a stored blob are rendered; classification failures may still appear under `All` once their image is available.
- Reprocessing occurs when classification is incomplete or `prompt_version` changes.
- Never log image bytes, API keys, or full base64 request bodies.

## Verification

- Unit-test LLM response validation, idempotent image upserts, and room-type filtering.
- Test processor success, repeated-job no-op behavior, and download/classification failures with mocked MLS and LLM clients.
- Verify that clicking each frontend filter changes the displayed photos, counts and ordering remain correct, and the carousel index resets.
- Run the worker against the MLS API and confirm that repeated polls do not duplicate rows or blobs.
- Run the repository build and manually verify listing-card thumbnails, the detail gallery, empty states, and image content routes.

## Future Enhancements

- Replace the in-memory queue with a durable queue supporting automatic retries and backoff.
- Reconcile and delete images removed from the MLS, including orphaned blobs.
- Add request concurrency and rate limiting for MLS and OpenRouter calls.
- Add classification history if auditability or multiple model comparisons become requirements.
