# Documentation site

Run from the repository root.

```sh
bun install --frozen-lockfile
bunx --no-install vite --config docs/site/vite.config.ts
```

Check and build the static artifact.

```sh
bunx --no-install biome check docs/site
bunx --no-install tsc -p docs/site/tsconfig.json
bunx --no-install vite build --config docs/site/vite.config.ts
bunx --no-install vite preview --config docs/site/vite.config.ts
```

The output lives in `docs/site/dist/`. GitHub Pages publishes it at the root
of [ui.fx.gd](https://ui.fx.gd/).

To add an example, register its page in `routes.ts` and add the page's content
to `example-pages.tsx`. Put the demo in a standalone TSX file in `examples/`.
Import the component and the same file with `?raw` for the copyable source.
Use public `@fx/ui` imports. To add a manual route, register its Markdown in
`routes.ts` and include the source in the glob in `manual-content.ts`.

Use Storybook for component development and isolated states.
