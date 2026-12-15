import { describe, expect, it } from "vitest";
import { isOrganizerTab, isPhotoCursor, isPhotoObjectKey } from "./gallery";
import { isCoverObjectKey, isPublicMediaKey } from "./upload-rules";

const EVENT = "01JF0000000000000000000000";
const PHOTO = "01JF1111111111111111111111";

describe("cursor organizer dan tab", () => {
  it("cursor organizer harus ULID", () => {
    expect(isPhotoCursor(PHOTO)).toBe(true);
    expect(isPhotoCursor("1 OR 1=1")).toBe(false);
  });

  it("hanya menerima tab yang dikenal", () => {
    expect(isOrganizerTab("pending")).toBe(true);
    expect(isOrganizerTab("approved")).toBe(false);
    expect(isOrganizerTab(undefined)).toBe(false);
  });
});

describe("isPhotoObjectKey", () => {
  it("menerima key foto yang sama", () => {
    expect(isPhotoObjectKey(`events/${EVENT}/original/${PHOTO}.jpg`, EVENT, PHOTO)).toBe(true);
    expect(isPhotoObjectKey(`events/${EVENT}/display/${PHOTO}.webp`, EVENT, PHOTO)).toBe(true);
    expect(isPhotoObjectKey(`events/${EVENT}/thumb/${PHOTO}.webp`, EVENT, PHOTO)).toBe(true);
  });

  it("menolak key event/foto lain atau path aneh", () => {
    expect(isPhotoObjectKey(`events/${EVENT}/thumb/${PHOTO}.webp`, "LAIN", PHOTO)).toBe(false);
    expect(isPhotoObjectKey(`events/${EVENT}/thumb/LAIN.webp`, EVENT, PHOTO)).toBe(false);
    expect(isPhotoObjectKey(`events/${EVENT}/cover/${PHOTO}.webp`, EVENT, PHOTO)).toBe(false);
    expect(isPhotoObjectKey(`events/${EVENT}/thumb/../../x/${PHOTO}.webp`, EVENT, PHOTO)).toBe(false);
    expect(isPhotoObjectKey(`events/${EVENT}`, EVENT, PHOTO)).toBe(false);
  });
});

describe("isCoverObjectKey", () => {
  it("menerima key banner untuk event yang sama", () => {
    expect(isCoverObjectKey(`events/${EVENT}/cover/${PHOTO}.webp`, EVENT)).toBe(true);
    expect(isCoverObjectKey(`events/${EVENT}/cover/${PHOTO}.jpg`, EVENT)).toBe(true);
  });

  it("menolak key event lain, varian foto, atau format asing", () => {
    expect(isCoverObjectKey(`events/${EVENT}/cover/${PHOTO}.webp`, "LAIN")).toBe(false);
    expect(isCoverObjectKey(`events/${EVENT}/original/${PHOTO}.webp`, EVENT)).toBe(false);
    expect(isCoverObjectKey(`events/${EVENT}/cover/${PHOTO}.png`, EVENT)).toBe(false);
    expect(isCoverObjectKey(`events/${EVENT}/cover/bukan-ulid.webp`, EVENT)).toBe(false);
    expect(isCoverObjectKey(`events/${EVENT}/cover/../${PHOTO}.webp`, EVENT)).toBe(false);
  });
});

describe("isPublicMediaKey", () => {
  it("menerima semua varian media foto dan banner dengan ULID valid", () => {
    expect(isPublicMediaKey(`events/${EVENT}/cover/${PHOTO}.webp`)).toBe(true);
    expect(isPublicMediaKey(`events/${EVENT}/original/${PHOTO}.jpg`)).toBe(true);
    expect(isPublicMediaKey(`events/${EVENT}/display/${PHOTO}.webp`)).toBe(true);
    expect(isPublicMediaKey(`events/${EVENT}/thumb/${PHOTO}.webp`)).toBe(true);
  });

  it("menolak path traversal, folder tak dikenal, dan ekstensi asing", () => {
    expect(isPublicMediaKey(`events/${EVENT}/secret/${PHOTO}.webp`)).toBe(false);
    expect(isPublicMediaKey(`events/${EVENT}/cover/${PHOTO}.png`)).toBe(false);
    expect(isPublicMediaKey(`events/../${EVENT}/cover/${PHOTO}.webp`)).toBe(false);
    expect(isPublicMediaKey(`other/${EVENT}/cover/${PHOTO}.webp`)).toBe(false);
    expect(isPublicMediaKey(`events/bukan-ulid/cover/${PHOTO}.webp`)).toBe(false);
  });
});
