import assert from "node:assert/strict";
import test from "node:test";
import { legacyBookURL } from "../public/book-url.js";

const books = [{ id: "fantlab-1" }];
const origin = "https://goodbooks.lightjammer.xyz";

test("legacy book links redirect to the book page and preserve search and fragment", () => {
  for (const pathname of ["/", "/index.html"]) {
    const url = new URL(`${pathname}?q=space&book=fantlab-1#search`, origin);
    assert.equal(legacyBookURL(url, books)?.href, `${origin}/books/fantlab-1?q=space#search`);
  }
});

test("only legacy links to a known book redirect", () => {
  for (const path of ["/", "/?book=missing", "/books/fantlab-1?book=fantlab-1"]) {
    assert.equal(legacyBookURL(new URL(path, origin), books), null);
  }
});
