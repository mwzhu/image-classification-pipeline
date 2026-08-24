import {
  ROOM_TYPES,
  parseClassificationResult,
  type ClassificationResult,
} from "./types";

const DEFAULT_BASE_URL = "https://openrouter.ai/api/v1";

interface OpenRouterResponse {
  choices?: Array<{
    message?: {
      content?: unknown;
    };
  }>;
}

export interface OpenRouterVisionClientOptions {
  apiKey?: string;
  model?: string;
  baseUrl?: string;
  fetch?: typeof fetch;
}

export class OpenRouterVisionClient {
  readonly model: string;

  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetch: typeof fetch;

  constructor(options: OpenRouterVisionClientOptions = {}) {
    this.apiKey = options.apiKey ?? process.env.OPENROUTER_API_KEY ?? "";
    this.model = options.model ?? process.env.OPENROUTER_MODEL ?? "";
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, "");
    this.fetch = options.fetch ?? globalThis.fetch;

    if (!this.apiKey) {
      throw new Error("OPENROUTER_API_KEY is required");
    }
    if (!this.model) {
      throw new Error("OPENROUTER_MODEL is required");
    }
  }

  async classifyImage(
    image: Buffer,
    mimeType = "image/jpeg",
  ): Promise<ClassificationResult> {
    if (image.length === 0) {
      throw new Error("Image must not be empty");
    }
    if (!mimeType.startsWith("image/")) {
      throw new Error("Image MIME type must start with image/");
    }

    const response = await this.fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        messages: [
          {
            role: "system",
            content:
              "Classify the real-estate photo into exactly one room type from the provided taxonomy. Use other when the scene is ambiguous or unsupported.",
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Return exactly one room type: ${ROOM_TYPES.join(", ")}.`,
              },
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${image.toString("base64")}`,
                },
              },
            ],
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "room_classification",
            strict: true,
            schema: {
              type: "object",
              properties: {
                roomType: {
                  type: "string",
                  enum: ROOM_TYPES,
                },
              },
              required: ["roomType"],
              additionalProperties: false,
            },
          },
        },
      }),
    });

    if (!response.ok) {
      throw new Error(
        `OpenRouter classification request failed with status ${response.status}`,
      );
    }

    const payload = (await response.json()) as OpenRouterResponse;
    const content = payload.choices?.[0]?.message?.content;

    if (typeof content !== "string") {
      throw new Error("OpenRouter returned an invalid classification response");
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new Error("OpenRouter returned an invalid classification response");
    }

    return parseClassificationResult(parsed);
  }
}
