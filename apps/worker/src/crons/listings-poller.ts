import { createLogger } from "@house-listings/logger";
import { Queue } from "../queue/queue";
import { processListingJob } from "../queue/processors/listing-processor";
import { mlsApi } from "../mls-api";
import { config } from "../config";
import { createPoller } from "../utils/poller";

interface ListingJobData {
  mls_id: string;
}

const log = createLogger("listings-poller");
const queueLog = createLogger("listings-queue");

const listingsQueue = new Queue<ListingJobData>("listings");
listingsQueue.process(processListingJob);

listingsQueue.on("completed", (job) => {
  queueLog.log(`Job ${job.id} completed for listing ${job.data.mls_id}`);
});
listingsQueue.on("failed", (job, err) => {
  queueLog.error(`Job ${job.id} failed for listing ${job.data.mls_id}:`, err);
});

async function pollListings(): Promise<void> {
  log.log("Polling listings...");
  try {
    const listings = await mlsApi.listListings();
    log.log(`Found ${listings.length} listings, queuing...`);
    for (const item of listings) {
      await listingsQueue.add("ingest", { mls_id: item.mls_id });
    }
  } catch (err) {
    log.error("Poll failed:", err);
  }
}

export function startListingsPoller(): void {
  const poller = createPoller(pollListings, config.pollIntervalMs);
  poller.start();
  log.info(`Started. Polling every ${config.pollIntervalMs / 1000}s`);
}
