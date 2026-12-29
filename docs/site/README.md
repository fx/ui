# Documentation site

Run from the repository root.

```sh
bun install --frozen-lockfile
bunx --no-install vite --config docs/site/vite.config.ts
```

Check and build the static artifact.

```sh
bunx --no-install biome check docs/site
bun docs/site/check-catalog.ts
bunx --no-install tsc -p docs/site/tsconfig.json
bunx --no-install vite build --config docs/site/vite.config.ts
bunx --no-install vite preview --config docs/site/vite.config.ts
```

The output lives in `docs/site/dist/`. GitHub Pages publishes it at the root
of [ui.fx.gd](https://ui.fx.gd/).

To add an example, put a standalone TSX file in the matching group under
`examples/` and register the page in that group's index. Use a default
component function and public `@fx/ui` imports. The site loads that file as
the demo and as the copyable source. Name the file after the route slug,
and use the public component's source module basename in `module`.
Compound components exported by one module share a page.

For a complete screen, use `examples/screens/` and omit `module`. To add a
manual route, register its Markdown in `routes.ts` and include the source in
the glob in `manual-content.ts`.

Use Storybook for component development and isolated states.
