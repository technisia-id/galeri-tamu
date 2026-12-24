import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import {
  checkTextSafety,
  evaluateOpenAiScores,
  evaluateSkinHeuristic,
  normalizeForModeration,
} from "./moderation";

describe("Bot Penjaga Galeri — text filter", () => {
  it("allows normal Indonesian & English captions", () => {
    expect(checkTextSafety("Selamat menempuh hidup baru!")).toEqual({ ok: true });
    expect(checkTextSafety("Belajar JavaScript bareng temen")).toEqual({ ok: true });
    expect(checkTextSafety("Wefie bareng keluarga di pelaminan")).toEqual({ ok: true });
  });

  it("blocks explicit Indonesian & English words including leetspeak", () => {
    expect(checkTextSafety("link bokep viral").ok).toBe(false);
    expect(checkTextSafety("b0k3p mantap").ok).toBe(false);
    expect(checkTextSafety("p0rn video").ok).toBe(false);
    expect(checkTextSafety("open bo murah").ok).toBe(false);
    expect(checkTextSafety("boooookep").ok).toBe(false);
  });

  it("normalizes leetspeak and repeated chars", () => {
    expect(normalizeForModeration("B0K3PPP")).toBe("bokep");
  });
});

describe("Bot Penjaga Galeri — OpenAI moderation thresholds", () => {
  it("approves clean images", () => {
    expect(evaluateOpenAiScores(false, { sexual: 0.01, "violence/graphic": 0.002 }).safe).toBe(true);
  });

  it("rejects sexual, graphic violence, or flagged images", () => {
    expect(evaluateOpenAiScores(false, { sexual: 0.32 }).safe).toBe(false);
    expect(evaluateOpenAiScores(false, { "violence/graphic": 0.45 }).safe).toBe(false);
    expect(evaluateOpenAiScores(true, { sexual: 0.1 }).safe).toBe(false);
  });
});

describe("Bot Penjaga Galeri — skin exposure heuristic", () => {
  it("allows normal portraits and event photos", () => {
    expect(evaluateSkinHeuristic(0.22, 0.35)).toBe(true);
    expect(evaluateSkinHeuristic(0.4, 0.5)).toBe(true);
  });

  it("rejects excessive overall or center skin exposure", () => {
    expect(evaluateSkinHeuristic(0.55, 0.5)).toBe(false);
    expect(evaluateSkinHeuristic(0.45, 0.68)).toBe(false);
  });
});
