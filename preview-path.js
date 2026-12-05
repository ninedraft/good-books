export function previewPath(id) {
  const key = Array.from(new TextEncoder().encode(id), (byte) =>
    byte.toString(16).padStart(2, "0")
  ).join("");
  return `/_book-previews/${key}`;
}
