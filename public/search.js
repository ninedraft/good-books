const aliases = { tag: "tags", authors: "author" };
const exactFields = new Set(["tags", "year", "pages", "isbn"]);
const filterFields = [
  "tag", "author", "title", "subtitle", "translator", "year", "language", "originalLanguage",
  "publisher", "edition", "pages", "isbn", "series", "description",
];
const queryToken = /(?:([\w-]+):(?=\S))?(?:"((?:\\.|[^"\\])*)"?|([^\s"]+))/gu;

const normalize = (value) => String(value).normalize("NFKC").trim().replace(/\s+/gu, " ");
const unquote = (value) => value.replace(/\\(["\\])/g, "$1");

function literalPattern(value, start = "", end = "") {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`${start}${escaped}${end}`, "iu");
}

export function formatFilter(field, value) {
  const text = String(value).normalize("NFKC");
  return /[\s"\\]/u.test(text)
    ? `${field}:"${text.replace(/["\\]/g, "\\$&")}"`
    : `${field}:${text}`;
}

export function filterBooks(books, query) {
  const tokens = query.normalize("NFKC").matchAll(queryToken);
  const terms = [];

  for (const [, key, phrase, word] of tokens) {
    const field = key?.toLowerCase();
    const name = Object.hasOwn(aliases, field) ? aliases[field] : field;
    const value = normalize(phrase == null ? word : unquote(phrase));
    if (!value) continue;

    const pattern = exactFields.has(name) ? literalPattern(value, "^", "$") : literalPattern(value);
    terms.push({ name, pattern });
  }

  return books.filter((book) => terms.every(({ name, pattern }) => {
    const key = name && Object.keys(book).find((field) => field.toLowerCase() === name);
    const values = (name ? [key && book[key]] : [book.title, book.author]).flat();
    return values.some((value) =>
      (typeof value === "string" || typeof value === "number") && pattern.test(normalize(value))
    );
  }));
}

export function filterSuggestions(books) {
  const values = new Map(filterFields.map((field) => {
    const key = aliases[field] ?? field;
    const entries = books.flatMap((book) => book[key] ?? [])
      .filter((value) => typeof value === "string" || typeof value === "number")
      .map(String)
      .filter((value) => value.trim());
    const unique = new Map(entries.map((value) => [normalize(value).toLowerCase(), value]));
    return [key.toLowerCase(), [...unique.values()].sort((a, b) => a.localeCompare(b))];
  }));

  return (query, caret) => {
    const active = [...query.matchAll(queryToken)].find((token) =>
      token.index <= caret && caret <= token.index + token[0].length
    );
    const start = active?.index ?? caret;
    const end = active ? start + active[0].length : caret;
    const prefix = query.slice(start, caret).normalize("NFKC");
    const selector = /^([\w-]+):/u.exec(prefix);
    let items = [];

    if (selector) {
      const field = selector[1].toLowerCase();
      const key = Object.hasOwn(aliases, field) ? aliases[field] : field;
      const [, , phrase] = prefix.matchAll(queryToken).next().value ?? [];
      const value = normalize(phrase == null ? prefix.slice(selector[0].length) : unquote(phrase));
      const pattern = literalPattern(value);
      const exact = literalPattern(value, "^", "$");
      items = (values.get(key) ?? [])
        .filter((entry) => pattern.test(normalize(entry)) && !exact.test(normalize(entry)))
        .slice(0, 8)
        .map((entry) => formatFilter(selector[1], entry));
    } else if (/^[\w-]*$/u.test(prefix) && !active?.[1] && active?.[2] == null) {
      const pattern = literalPattern(prefix, "^");
      items = filterFields.filter((field) => pattern.test(field)).slice(0, 8).map((field) => `${field}:`);
    }

    return { start, end, items, choosingField: !selector };
  };
}
