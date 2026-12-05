import { bookID } from "./public/book-url.js";
import { previewPath } from "./preview-path.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const book = bookID(url);
    if (book && (request.method === "GET" || request.method === "HEAD")) {
      url.pathname = previewPath(book);
      url.search = "";
      const preview = await env.ASSETS.fetch(new Request(url, request));
      if (preview.ok || preview.status === 304) return preview;
    }
    return env.ASSETS.fetch(request);
  },
};
