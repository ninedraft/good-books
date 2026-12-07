import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { bookPath } from "../public/book-url.js";

const origin = "https://goodbooks.lightjammer.xyz";
const publicDir = new URL("../public/", import.meta.url);
const previewDir = new URL("books/", publicDir);
const template = await readFile(new URL("index.html", publicDir), "utf8");
const books = JSON.parse(await readFile(new URL("books.json", publicDir), "utf8"));
const defaultMetadata = /  <meta name="description"[^\n]*\n  <title>[^\n]*<\/title>/u;
if (!defaultMetadata.test(template)) throw new Error("Missing catalogue metadata in index.html.");

function escapeHTML(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function coverURL(book) {
  const file = book.cover_file && URL.parse(book.cover_file, origin);
  if (file?.origin === origin) return file.href;

  for (const [value, base] of [[book.cover_url, undefined], [book.cover, origin]]) {
    const url = value && URL.parse(value, base);
    if (["http:", "https:"].includes(url?.protocol)) return url.href;
  }
  return null;
}

const pages = books.map((book) => {
  const canonical = new URL(bookPath(book.id), origin);
  if (!book.id || /[/\\\0]/u.test(book.id) || !canonical.pathname.startsWith("/books/")) {
    throw new Error(`Invalid book ID for a static page: ${JSON.stringify(book.id)}`);
  }
  const directory = new URL(`.${canonical.pathname}/`, publicDir);
  return { book, canonical, directory };
});

await rm(previewDir, { recursive: true, force: true });
await Promise.all(pages.map(async ({ book, canonical, directory }) => {
  const title = `${book.title} — ${[book.author].flat().join(", ")}`;
  const description = book.description?.trim().replace(/\s+/gu, " ") || title;
  const image = coverURL(book);
  const head = [
    '<base href="/">',
    `<title>${escapeHTML(title)} | Good Books</title>`,
    `<link rel="canonical" href="${escapeHTML(canonical.href)}">`,
    `<meta name="description" content="${escapeHTML(description)}">`,
    '<meta property="og:type" content="book">',
    '<meta property="og:site_name" content="Good Books">',
    `<meta property="og:url" content="${escapeHTML(canonical.href)}">`,
    `<meta property="og:title" content="${escapeHTML(title)}">`,
    `<meta property="og:description" content="${escapeHTML(description)}">`,
    '<meta name="twitter:card" content="summary">',
  ];
  if (image) {
    head.push(
      `<meta property="og:image" content="${escapeHTML(image)}">`,
      `<meta property="og:image:alt" content="${escapeHTML(book.title)}">`,
    );
  }
  const html = template.replace(defaultMetadata,
    () => head.map((line) => `  ${line}`).join("\n"));
  await mkdir(directory, { recursive: true });
  await writeFile(new URL("index.html", directory), html);
}));
console.log(`Generated ${pages.length} book pages.`);
