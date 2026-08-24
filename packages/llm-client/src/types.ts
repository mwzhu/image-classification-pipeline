export const ROOM_TYPES = [
  "exterior",
  "kitchen",
  "living_room",
  "bedroom",
  "dining_room",
  "bathroom",
  "other",
] as const;

export type RoomType = (typeof ROOM_TYPES)[number];

export interface ClassificationResult {
  roomType: RoomType;
}

export function isRoomType(value: unknown): value is RoomType {
  return typeof value === "string" && ROOM_TYPES.includes(value as RoomType);
}

export function parseClassificationResult(value: unknown): ClassificationResult {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    Object.keys(value).length !== 1 ||
    !("roomType" in value) ||
    !isRoomType(value.roomType)
  ) {
    throw new Error("Invalid room classification response");
  }

  return { roomType: value.roomType };
}
