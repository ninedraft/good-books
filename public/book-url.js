export function bookPath(id) {
  if (id === "." || id === "..") return `/?${new URLSearchParams({ book: id })}`;
  return `/books/${encodeURIComponent(id)}`;
}

export function bookID(url) {
  if (url.pathname === "/" || url.pathname === "/index.html") {
    return url.searchParams.get("book");
  }
  const match = /^\/books\/([^/]+)\/?$/u.exec(url.pathname);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

export function legacyBookURL(url, books) {
  if (url.pathname !== "/" && url.pathname !== "/index.html") return null;
  const id = bookID(url);
  if (!id || !books.some((book) => book.id === id)) return null;

  const path = bookPath(id);
  if (!path.startsWith("/books/")) return null;

  const target = new URL(url);
  target.pathname = path;
  target.searchParams.delete("book");
  return target;
}
