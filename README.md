# Good Books

A static book catalogue built with HTML, CSS, and vanilla JavaScript. The grid and book detail view share a search bar and use URL parameters for shareable links.

## Preview

```sh
mise install
mise exec -- pnpm dev
```

Open <http://127.0.0.1:8787>. Run the search checks with `mise exec -- pnpm test`.

## Edit the catalogue

[Suggest a book or correction](https://github.com/ninedraft/good-books/issues/new?template=book-entry.yml) for a maintainer to review. If you prefer to submit the change as a pull request, [edit `books.json` on GitHub](https://github.com/ninedraft/good-books/edit/master/public/books.json) and follow the prompts to fork the repository and propose your change.

Add entries to `public/books.json`. Each needs a unique, stable `id`, a `title`, and an `author`. Use a list for multiple authors. Supported metadata includes `subtitle`, `year` (first publication), `language`, `originalLanguage`, `translator`, `publisher`, `edition`, `pages`, `isbn`, `series`, `description`, and `tags`. Set `cover_file` to a same-origin path such as `covers/the-time-machine.jpg` for an image in `public/covers/`, or set `cover_url` to an absolute HTTP(S) image URL. A valid local path takes precedence if you provide both. If the selected image fails to load, its title appears in place of the cover. Existing `cover` entries still work.

Use the optional `links` object to map labels such as Goodreads or FantLab to external URLs. The detail view groups tags, authors, and external links in that order and sorts each group alphabetically by label.

Use the optional `ratings` object to enter scores manually. Keys are source labels and can be any name. Each source must provide an object with numeric `rating` and `max_rating` fields.

```json
{
  "ratings": {
    "goodreads": { "rating": 4.2, "max_rating": 5 },
    "Example review site": { "rating": 8.6, "max_rating": 10 }
  }
}
```

Search terms look through the title and author. Combine terms with filters such as `tag:Космоопера year:1989` or `tag:"Открытый космос"`. Tags, years, ISBNs, and page counts match exactly. Search ignores letter case and normalizes Unicode.

Type a field name or a filter such as `tag:sci` to see completions from the catalogue. Choose one by clicking it or pressing an arrow key and Enter.

Each book with a local WebP cover links to its source edition.

## Cloudflare

Wrangler serves `public/` at [goodbooks.lightjammer.xyz](https://goodbooks.lightjammer.xyz). Verify the configuration with `mise exec -- pnpm run deploy --dry-run`. Publish with `mise exec -- pnpm run deploy`.

Wrangler generates one HTML file with social preview metadata per book from `public/books.json`. Cloudflare Static Assets serves those files at `/books/<id>`. Deploy after editing the catalogue to refresh the pages and previews.

The Cloudflare **Good Books legacy book links** redirect rule sends bare `?book=<id>` links for the original catalogue entries to `/books/<id>`. The catalogue also redirects legacy links in the browser and preserves additional query parameters such as `q`.
