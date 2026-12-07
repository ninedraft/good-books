import { bookID, bookPath, legacyBookURL } from "./book-url.js";
import { filterBooks, filterSuggestions, formatFilter } from "./search.js";

const form = document.querySelector("#search");
const input = document.querySelector("#query");
const hasAutoSizing = CSS.supports("field-sizing", "content");
const clearQuery = document.querySelector(".clear-query");
const options = document.querySelector("#filter-options");
const view = document.querySelector("#view");
const status = document.querySelector("#status");
const heading = document.querySelector("#view-heading");
const notice = document.querySelector("#notice");
const fields = {
  year: "First published",
  language: "Language",
  originalLanguage: "Original language",
  translator: "Translator",
  publisher: "Publisher",
  edition: "Edition",
  pages: "Pages",
  isbn: "ISBN",
  series: "Series",
};

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text != null) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function link(text, href) {
  const anchor = node("a", text);
  anchor.href = href;
  return anchor;
}

function catalogueURL(query, id) {
  const url = new URL(id ? bookPath(id) : "/", location.origin);
  if (query.trim()) url.searchParams.set("q", query);
  return url.pathname + url.search;
}

function filterURL(field, value) {
  return catalogueURL(formatFilter(field, value));
}

function webURL(value, base) {
  if (typeof value !== "string" || !value.trim()) return null;
  const url = URL.parse(value, base);
  return ["http:", "https:"].includes(url?.protocol) ? url.href : null;
}

function cover(book, detailed = false) {
  const frame = node("figure", null, "cover");
  frame.append(node("span", book.title));

  const local = URL.parse(webURL(book.cover_file, document.baseURI) ?? "");
  const source = local?.origin === location.origin
    ? local.href
    : webURL(book.cover_url) ?? webURL(book.cover, document.baseURI);
  if (source) {
    const image = node("img");
    image.alt = detailed ? `Cover of ${book.title}` : "";
    image.loading = detailed ? "eager" : "lazy";
    image.decoding = "async";
    image.addEventListener("load", () => { frame.firstChild.hidden = true; });
    image.addEventListener("error", () => image.remove());
    image.referrerPolicy = "no-referrer";
    image.src = source;
    frame.append(image);
  }

  if (!detailed) frame.setAttribute("aria-hidden", "true");
  return frame;
}

function linkList(links, className) {
  const list = node("ul", null, className);
  links.sort((a, b) => a.textContent.localeCompare(b.textContent));
  for (const anchor of links) {
    const item = node("li");
    item.append(anchor);
    list.append(item);
  }
  return list;
}

function tagLinks(book) {
  return (book.tags ?? []).map((tag) => link(tag, filterURL("tag", tag)));
}

function card(book, query) {
  const item = node("li", null, "card");
  const title = node("h3");
  const url = catalogueURL(query, book.id);
  title.append(link(book.title, url));
  const thumbnail = link("", url);
  thumbnail.tabIndex = -1;
  thumbnail.setAttribute("aria-hidden", "true");
  thumbnail.append(cover(book));
  const text = node("div");
  text.append(title, node("p", [book.author].flat().join(", "), "card-author"));
  const meta = [book.year, book.language].filter(Boolean).join(" · ");
  if (meta) text.append(node("p", meta, "card-meta"));
  if (book.tags?.length) text.append(linkList(tagLinks(book), "tag-list"));
  item.append(thumbnail, text);
  return item;
}

function relatedLinks(book) {
  const related = node("section", null, "related");
  const authors = [book.author].flat().map((author) =>
    link(`All books by ${author}`, filterURL("author", author))
  );
  const external = [];
  for (const [label, value] of Object.entries(book.links ?? {})) {
    const url = webURL(value);
    if (url) external.push(link(label, url));
  }

  related.append(node("h4", "Links"));
  for (const [label, links] of [
    ["Tags", tagLinks(book)],
    ["Authors", authors],
    ["External links", external],
  ]) {
    if (!links.length) continue;
    const list = linkList(links, "resources");
    list.setAttribute("role", "list");
    list.setAttribute("aria-label", label);
    related.append(list);
  }
  return related;
}

function bookRatings(ratings) {
  const values = node("dl");
  const sources = Object.entries(ratings ?? {}).sort(([a], [b]) => a.localeCompare(b));
  for (const [source, entry] of sources) {
    const { rating, max_rating: maxRating } = entry ?? {};
    if (!Number.isFinite(rating) || !Number.isFinite(maxRating) ||
        maxRating <= 0 || rating < 0 || rating > maxRating) continue;

    const value = node("dd");
    const star = node("span", "⭐");
    star.setAttribute("aria-hidden", "true");
    value.append(star, ` ${rating}/${maxRating}`);
    values.append(node("dt", source), value);
  }

  if (!values.childElementCount) return null;
  const section = node("section", null, "ratings");
  section.append(node("h4", "Ratings"), values);
  return section;
}

function bookDetails(book) {
  const article = node("article", null, "book");

  const information = node("div", null, "book-info");
  const title = node("h3", book.title, "book-title");
  title.id = "book-title";
  article.setAttribute("aria-labelledby", title.id);
  information.append(title);
  if (book.subtitle) information.append(node("p", book.subtitle, "subtitle"));
  information.append(node("p", [book.author].flat().join(", "), "book-author"));

  const attributes = node("dl", null, "attributes");
  for (const [key, label] of Object.entries(fields)) {
    if (book[key] != null && book[key] !== "") {
      attributes.append(node("dt", label), node("dd", book[key]));
    }
  }
  if (attributes.children.length) information.append(attributes);
  const ratings = bookRatings(book.ratings);
  if (ratings) information.append(ratings);
  if (book.description) {
    information.append(node("h4", "Description"), node("p", book.description, "description"));
  }

  article.append(information, cover(book, true), relatedLinks(book));
  return article;
}

function resultsList(books, query, selected) {
  const sidebar = node("nav", null, "result-list");
  sidebar.setAttribute("aria-label", "Catalogue results");
  sidebar.append(node("h3", "Catalogue results"), link("Back to grid", catalogueURL(query)));
  const list = node("ul");

  for (const book of books) {
    const item = node("li");
    const anchor = link(book.title, catalogueURL(query, book.id));
    if (book.id === selected.id) anchor.setAttribute("aria-current", "page");
    item.append(anchor);
    list.append(item);
  }

  if (books.length) sidebar.append(list);
  return sidebar;
}

let books;
let suggest;
let completion;
let activeOption = -1;

function render() {
  const params = new URLSearchParams(location.search);
  const query = params.get("q") ?? "";
  const id = bookID(new URL(location.href));
  const selected = id && books.find((book) => book.id === id);
  const results = filterBooks(books, query);
  const count = `${results.length} ${results.length === 1 ? "book" : "books"}`;
  heading.textContent = selected ? "Book details" : query.trim() ? "Search results" : "Catalogue";
  status.textContent = query.trim() ? `${count} found` : count;
  notice.hidden = true;
  document.title = selected ? `${selected.title} · Good Books` : "Good Books";

  if (selected) {
    const layout = node("div", null, "viewer");
    layout.append(bookDetails(selected), resultsList(results, query, selected));
    view.replaceChildren(layout);
    return;
  }

  const list = node("ul", null, "catalogue");
  list.setAttribute("role", "list");
  list.append(...results.map((book) => card(book, query)));
  view.replaceChildren(list);
  if (id || !results.length) {
    notice.textContent = id ? "This book is not in the catalogue." : "No books match this query.";
    notice.hidden = false;
  }
}

function syncQueryField() {
  clearQuery.hidden = !input.value;
  if (hasAutoSizing) return;
  input.style.height = "";
  const borderHeight = input.offsetHeight - input.clientHeight;
  input.style.height = `${input.scrollHeight + borderHeight}px`;
}

function updateQuery() {
  syncQueryField();
  const method = bookID(new URL(location.href)) ? "pushState" : "replaceState";
  history[method](null, "", catalogueURL(input.value));
  if (books) render();
}

function restoreQuery() {
  input.value = new URLSearchParams(location.search).get("q") ?? "";
  syncQueryField();
  closeOptions();
  if (books) render();
}

function closeOptions() {
  activeOption = -1;
  options.hidden = true;
  input.removeAttribute("aria-activedescendant");
}

function acceptOption(value) {
  const { start, end, choosingField } = completion;
  const separator = choosingField || /^\s/u.test(input.value.slice(end)) ? "" : " ";
  input.setRangeText(value + separator, start, end, "end");
  closeOptions();
  updateQuery();
  if (choosingField) showOptions();
}

function showOptions() {
  closeOptions();
  if (!suggest || input.selectionStart !== input.selectionEnd) return;
  completion = suggest(input.value, input.selectionStart);
  if (!completion.items.length) return;

  options.replaceChildren(...completion.items.map((item, index) => {
    const option = node("li", item);
    option.id = `filter-option-${index}`;
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");
    option.addEventListener("click", () => acceptOption(item));
    return option;
  }));
  options.hidden = false;
  options.scrollTop = 0;
}

input.addEventListener("keydown", (event) => {
  if (event.isComposing || event.shiftKey || event.ctrlKey || event.metaKey) return;
  if (event.altKey) {
    if (event.key === "ArrowDown" && options.hidden) {
      showOptions();
      if (!options.hidden) event.preventDefault();
    }
    return;
  }

  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    if (options.hidden) return;
    event.preventDefault();
    options.children[activeOption]?.setAttribute("aria-selected", "false");
    const count = options.children.length;
    const direction = event.key === "ArrowDown" ? 1 : -1;
    const from = activeOption < 0 && direction < 0 ? 0 : activeOption;
    activeOption = (from + direction + count) % count;
    const option = options.children[activeOption];
    option.setAttribute("aria-selected", "true");
    input.setAttribute("aria-activedescendant", option.id);
    option.scrollIntoView({ block: "nearest" });
  } else if (event.key === "Enter") {
    event.preventDefault();
    if (activeOption >= 0) acceptOption(completion.items[activeOption]);
    else form.requestSubmit();
  } else if (event.key === "Escape" && !options.hidden) {
    event.preventDefault();
    closeOptions();
  }
});

input.addEventListener("keyup", (event) => {
  if (!event.isComposing && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) showOptions();
});
input.addEventListener("focus", showOptions);
input.addEventListener("click", showOptions);
input.addEventListener("blur", closeOptions);
options.addEventListener("pointerdown", (event) => {
  if (event.target.closest('[role="option"]')) event.preventDefault();
});
clearQuery.addEventListener("click", () => {
  input.value = "";
  input.focus();
  closeOptions();
  updateQuery();
});

restoreQuery();
form.addEventListener("submit", (event) => {
  event.preventDefault();
  closeOptions();
  updateQuery();
});
function updateInput() {
  updateQuery();
  showOptions();
}
input.addEventListener("input", (event) => {
  if (event.isComposing) syncQueryField();
  else updateInput();
});
input.addEventListener("compositionstart", closeOptions);
input.addEventListener("compositionend", updateInput);
window.addEventListener("popstate", restoreQuery);
if (!hasAutoSizing) window.addEventListener("resize", syncQueryField);

try {
  status.textContent = "Loading books…";
  const response = await fetch("./books.json");
  if (!response.ok) throw new Error(`Catalogue request failed (${response.status})`);
  books = await response.json();
  const target = legacyBookURL(new URL(location.href), books);
  if (target) {
    location.replace(target);
  } else {
    suggest = filterSuggestions(books);
    render();
    if (document.activeElement === input) showOptions();
  }
} catch (error) {
  console.error(error);
  books = undefined;
  status.textContent = "The catalogue could not be loaded.";
}
