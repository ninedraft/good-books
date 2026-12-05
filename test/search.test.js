import assert from "node:assert/strict";
import test from "node:test";
import { filterBooks, filterSuggestions } from "../public/search.js";

const books = [
  { title: "The Time Machine", author: "H. G. Wells", year: 1895, tags: ["science fiction", "time travel"] },
  { title: "Frankenstein", author: "Mary Shelley", year: 1818, tags: ["science fiction"] },
  { title: "Pride and Prejudice", author: "Jane Austen", year: 1813, tags: ["romance"] },
  { title: "The Metamorphosis", author: "Franz Kafka", year: 1915, originalLanguage: "German" },
  { title: "Le Tour du monde en quatre-vingts jours", author: "Jules Verne", year: 1872 },
];
const titles = (query) => filterBooks(books, query).map((book) => book.title);

test("searches title and author across words, case, and Unicode forms", () => {
  assert.deepEqual(titles("ＦＲＡＮＫＥＮＳＴＥＩＮ shelley"), ["Frankenstein"]);
  assert.deepEqual(titles("romance"), []);
  const booksWithAccents = [{ title: "L’Étranger", author: ["Albert Camus", "Αλέξανδρος"] }];
  assert.equal(filterBooks(booksWithAccents, "e\u0301tranger ΑΛΈΞΑΝΔΡΟΣ").length, 1);
});

test("combines field filters with full tag matches and multiword values", () => {
  assert.deepEqual(titles('tag:"science fiction" AUTHOR:"H. G. Wells" year:1895'), ["The Time Machine"]);
  assert.deepEqual(titles('tag:fiction year:1818'), []);
  assert.deepEqual(titles("originalLanguage:German"), ["The Metamorphosis"]);
  assert.deepEqual(titles("year:18"), []);
  assert.deepEqual(titles("unknown:Frankenstein"), []);
});

test("treats punctuation in quoted filters literally", () => {
  const values = [{ title: "Example", author: 'A. "Ada" Example\\' }];
  const query = 'author:"A. \\"Ada\\" Example\\\\"';
  assert.deepEqual(filterBooks(values, query), values);
  assert.deepEqual(titles(".*"), []);
});

test("suggests field names and matching catalogue values", () => {
  const suggest = filterSuggestions(books);
  assert.ok(suggest("", 0).items.includes("publisher:"));
  assert.ok(suggest("", 0).items.includes("description:"));
  assert.ok(suggest("tag:", 4).items.includes('tag:"science fiction"'));
  assert.ok(suggest("tag:", 4).items.includes('tag:"time travel"'));
  assert.deepEqual(suggest("AU", 2).items, ["author:"]);
  assert.deepEqual(suggest("year:18", 7).items, ["year:1813", "year:1818", "year:1872", "year:1895"]);
  assert.deepEqual(suggest("author:wells", 12).items, ['author:"H. G. Wells"']);
  assert.deepEqual(suggest("missing:", 8).items, []);
});

test("completes only the active filter and quotes multiword or punctuated values", () => {
  const suggest = filterSuggestions(books);
  const prefix = 'wells tag:"SCIENCE F';
  const query = 'wells tag:"SCIENCE FICTION" year:1895';
  const { start, end, items } = suggest(query, prefix.length);
  assert.equal(query.slice(start, end), 'tag:"SCIENCE FICTION"');
  assert.equal(items[0], 'tag:"science fiction"');
  assert.deepEqual(titles(query.slice(0, start) + items[0] + query.slice(end)), ["The Time Machine"]);

  const catalogue = [{ title: "Sample", tags: ['À ＂quoted＂ tag'] }];
  const [completion] = filterSuggestions(catalogue)("tags:a\u0300", 7).items;
  assert.deepEqual(filterBooks(catalogue, completion), catalogue);
});
