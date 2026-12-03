import { strict as assert } from "assert";
import {
  checkOnedriveName,
  getHeader,
  graphRequestError,
  isRetryableStatus,
  retryDelayMs,
} from "../src/onedriveHttp";

describe("onedriveHttp: retries", () => {
  it("retries only throttling statuses", () => {
    assert.ok(isRetryableStatus(429));
    assert.ok(isRetryableStatus(503));
    for (const s of [200, 400, 401, 403, 404, 409, 500]) {
      assert.ok(!isRetryableStatus(s), `${s}`);
    }
  });

  it("honors Retry-After seconds, capped at two minutes", () => {
    assert.equal(retryDelayMs("7", 0), 7000);
    assert.equal(retryDelayMs("3600", 0), 120000);
  });

  it("backs off exponentially without a usable Retry-After", () => {
    assert.equal(retryDelayMs(undefined, 0), 1000);
    assert.equal(retryDelayMs(null, 3), 8000);
    assert.equal(retryDelayMs("not-a-number", 10), 32000);
  });

  it("finds headers regardless of case", () => {
    assert.equal(getHeader({ "retry-after": "5" }, "Retry-After"), "5");
    assert.equal(getHeader(undefined, "Retry-After"), undefined);
  });
});

describe("onedriveHttp: errors", () => {
  it("keeps the status and Graph's message", () => {
    const e = graphRequestError(
      400,
      JSON.stringify({ error: { code: "invalidRequest", message: "Bad name" } })
    );
    assert.equal(e.message, "Request failed, status 400: Bad name");
    assert.equal((e as any).status, 400);
  });

  it("falls back to the raw body when it is not JSON", () => {
    assert.equal(
      graphRequestError(502, "Bad Gateway").message,
      "Request failed, status 502: Bad Gateway"
    );
  });
});

describe("onedriveHttp: names", () => {
  it("accepts names OneDrive allows", () => {
    for (const k of [
      "a.md",
      "folder/note (1).md",
      "日本語/émoji 🎉.md",
      "#tag.md",
    ]) {
      assert.equal(checkOnedriveName(k), undefined, k);
    }
  });

  it("rejects each character OneDrive forbids", () => {
    for (const c of ['"', "*", ":", "<", ">", "?", "\\", "|"]) {
      const msg = checkOnedriveName(`dir/what${c}.md`);
      assert.ok(msg?.includes(`dir/what${c}.md`), c);
    }
  });
});
