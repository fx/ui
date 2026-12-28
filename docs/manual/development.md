# Development

Use Bun to install repository dependencies and maintain the authoritative `bun.lock`. The packed-consumer verification uses npm to test installation of the published package.

```sh
bun install          # Install dependencies
bun run build        # Build library
bun run test         # Run tests
bun run lint         # Lint with Biome
bun run tokens       # Regenerate the token CSS and reference from src/tokens/tokens.ts
bun run utilities    # Regenerate the utility class reference from src/browser/utilities.ts
bun run llms         # Regenerate llms.txt from the source, docs/manual/ and docs/cells.md
bun run storybook    # Start Storybook dev server
```
