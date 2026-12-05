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
