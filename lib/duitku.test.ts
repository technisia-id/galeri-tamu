import { describe, expect, it } from "vitest";
import {
  amountMatches,
  buildRequestSignature,
  computeCallbackSignature,
  duitkuCallbackSchema,
  getDuitkuConfig,
  mapResultCode,
  verifyCallbackSignature,
} from "./duitku";

describe("getDuitkuConfig", () => {
  it("mengembalikan null jika env kosong", () => {
    expect(getDuitkuConfig({})).toBeNull();
    expect(getDuitkuConfig({ DUITKU_MERCHANT_CODE: "DS123" })).toBeNull();
    expect(getDuitkuConfig({ DUITKU_MERCHANT_KEY: "secret" })).toBeNull();
  });

  it("memilih sandbox saat DUITKU_IS_PRODUCTION bukan true", () => {
    const cfg = getDuitkuConfig({
      DUITKU_MERCHANT_CODE: "DS123",
      DUITKU_MERCHANT_KEY: "key123",
      DUITKU_IS_PRODUCTION: "false",
    });
    expect(cfg).toEqual({
      merchantCode: "DS123",
      merchantKey: "key123",
      isProduction: false,
      apiBaseUrl: "https://api-sandbox.duitku.com",
      callbackUrl: null,
    });
  });

  it("memilih produksi saat DUITKU_IS_PRODUCTION=true", () => {
    const cfg = getDuitkuConfig({
      DUITKU_MERCHANT_CODE: "D999",
      DUITKU_MERCHANT_KEY: "prodkey",
      DUITKU_IS_PRODUCTION: "true",
      DUITKU_CALLBACK_URL: "https://example.com/api/webhooks/duitku",
    });
    expect(cfg?.isProduction).toBe(true);
    expect(cfg?.apiBaseUrl).toBe("https://api-prod.duitku.com");
    expect(cfg?.callbackUrl).toBe("https://example.com/api/webhooks/duitku");
  });

  it("mengizinkan sandbox saat VERCEL_ENV=production jika DUITKU_IS_PRODUCTION=false", () => {
    const cfg = getDuitkuConfig({
      DUITKU_MERCHANT_CODE: "DS123",
      DUITKU_MERCHANT_KEY: "key123",
      DUITKU_IS_PRODUCTION: "false",
      VERCEL_ENV: "production",
    });
    expect(cfg?.isProduction).toBe(false);
    expect(cfg?.apiBaseUrl).toBe("https://api-sandbox.duitku.com");
  });
});

describe("Duitku signatures", () => {
  it("menghitung x-duitku-signature SHA-256 dengan benar", () => {
    const sig = buildRequestSignature("DS123", "1700000000000", "secret-key");
    expect(sig).toHaveLength(64);
    expect(sig).toBe(buildRequestSignature("DS123", "1700000000000", "secret-key"));
  });

  it("memverifikasi callback signature MD5 dan menolak signature/merchant salah", () => {
    const config = { merchantCode: "DS123", merchantKey: "secret-key" };
    const sig = computeCallbackSignature(
      { merchantCode: "DS123", amount: "49000", merchantOrderId: "01JORDER" },
      config.merchantKey,
    );
    expect(
      verifyCallbackSignature(
        { merchantCode: "DS123", amount: "49000", merchantOrderId: "01JORDER", signature: sig },
        config,
      ),
    ).toBe(true);
    expect(
      verifyCallbackSignature(
        { merchantCode: "DS123", amount: "49000", merchantOrderId: "01JORDER", signature: sig.toUpperCase() },
        config,
      ),
    ).toBe(true);
    expect(
      verifyCallbackSignature(
        { merchantCode: "DS123", amount: "49000", merchantOrderId: "01JORDER", signature: "invalid" },
        config,
      ),
    ).toBe(false);
    expect(
      verifyCallbackSignature(
        { merchantCode: "OTHER", amount: "49000", merchantOrderId: "01JORDER", signature: sig },
        config,
      ),
    ).toBe(false);
  });
});

describe("duitkuCallbackSchema & helpers", () => {
  it("menerima amount string maupun number", () => {
    const base = {
      merchantCode: "DS123",
      merchantOrderId: "01JORDER",
      resultCode: "00",
      signature: "abcdef",
    };
    expect(duitkuCallbackSchema.parse({ ...base, amount: "49000" }).amount).toBe("49000");
    expect(duitkuCallbackSchema.parse({ ...base, amount: 49000 }).amount).toBe("49000");
  });

  it("memetakan resultCode dengan benar", () => {
    expect(mapResultCode("00")).toBe("paid");
    expect(mapResultCode("01")).toBe("failed");
    expect(mapResultCode("99")).toBeNull();
  });

  it("mencocokkan amount dengan jumlah rupiah", () => {
    expect(amountMatches("49000", 49000)).toBe(true);
    expect(amountMatches("49000.00", 49000)).toBe(true);
    expect(amountMatches("50000", 49000)).toBe(false);
    expect(amountMatches("abc", 49000)).toBe(false);
  });
});
