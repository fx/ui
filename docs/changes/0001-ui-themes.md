# 0001: Ship two UI themes

## Summary

Replace the single visual treatment across the package and browser modules.
The [theme spec](../specs/themes/index.md) defines the planned consumer contract.

**Spec:** [UI themes](../specs/themes/index.md)

**Status:** draft

**Depends on:** —

## Motivation

The current token model varies colour by mode, while components also set geometry,
shadows and some status colours directly. A palette swap alone cannot represent
both designs. Each design needs its own hierarchy across light and dark surfaces,
including when the host supplies text and line colours.

## Requirements

### Testing Requirements

Follow the [verification contract](../specs/architecture/index.md#verification),
the [testing pattern](../../CLAUDE.md#testing-pattern),
[story requirements](../../CLAUDE.md#stories-pattern) and [CI jobs](../../.github/workflows/ci.yml).

- Component tests MUST use Vitest and Testing Library and cover applicable variants, slots, class merging, refs, disabled states and interactions.
- Changes to appearance or API MUST update the affected stories.
- Lint, type checking, generated-file checks, unit tests, package verification and artifact tests MUST pass.
- The browser build MUST pass size, consumer type, Chromium, Firefox, WebKit and release commit checks.

Weakening a rule to land the change is a defect in the PR.

### Functional requirements

[Selection and mode](../specs/themes/index.md#theme-selection) and the
[visual and interaction requirements](../specs/themes/index.md#visual-language)
own acceptance, including the scenarios. The implementation MUST publish the
new default and the opt-in theme together, with their generated references.
Do not expose a partially styled theme between steps.

## Design

### Decisions

- Keep a single token source and ship both sets of styles through existing entries.
  Keep theme selectors low in specificity so consumer overrides still work.
  Use semantic slots or explicit component state for structural differences.
  Global utility rewrites would restyle unrelated host content. Runtime stylesheet
  injection would break the browser build's content security policy.
- Separate field fill from the host-mapped input line. A field and border
  both set to `#262b30` on a `#1c2024` panel yield only 1.15:1.
  Tune pairs on actual surfaces before accepting them. Preserve the derived
  foreground for a host danger fill. Give tinted status text and backgrounds
  independent roles so the same colour need not serve as both text and fill.
- Treat these as palette starting points. Validate all pairings before shipping.
  The light designs use dark ink and darker semantic accents on pale grounds.

  | Theme and mode | Page | Panel | Inset | Floating | Text | Primary |
  | --- | --- | --- | --- | --- | --- | --- |
  | webtui light | #fafafa | #fafafa | #f0f0f0 | #fafafa | #202020 | #202020 |
  | webtui dark | #121212 | #121212 | #1c1c1c | #121212 | #d4d4d4 | #d4d4d4 |
  | flat light | #edf1f4 | #ffffff | #e4ebef | #ffffff | #18242c | #085d80 |
  | flat dark | #14171a | #1c2024 | #22272b | #282d32 | #e3e6e8 | #8fc7dc |

- Use actual placement for list edges and actual option state for check marks.
  Global positioning flags, inferred button sizes, generated checkboxes
  with no accessible state and global focus suppression cannot establish those
  behaviours. Keep one interactive element per option.
- The default changes appearance and spacing for existing consumers. Document
  the impact on custom palettes, layout assumptions and menu positioning. Update
  the current neutral-only guidance as part of implementation.

### Non-goals

No theme picker or storage in the library, nested theme scopes, new runtime
dependency, demo application or changes to text cells.

## Tasks

Each top-level item is one PR. Keep preparatory work private to the implementation
until the final integration. Regenerate affected outputs and run the checks above
in each PR.

- [ ] 1. Prepare palette data and rendering tests.
  - [ ] Extend `src/tokens/tokens.ts` and `src/tokens/render.ts` for complete role sets, radii, focus, fills, tracks, status pairs, identities and chart colours. Keep existing public output until integration.
  - [ ] Extend `src/tokens/__tests__/tokens.test.ts` with role parity, host fallback and contrast checks across the matrix. Include muted text on highlighted surfaces, essential edges, host cursor and inverse ink (including fallback), status role mappings and destructive foreground derivation. Record the rationale for each host mapping in the token data.
- [ ] 2. Integrate styles and release both themes together after task 1.
  - [ ] Wire `scripts/generate-tokens.ts`, `src/styles/globals.css` and `src/browser/index.css`. Audit dark utilities, nested package dark scopes, nested browser schemes and fallback output. Regenerate both token stylesheets and `docs/tokens.md` with `bun run tokens`.
  - [ ] Apply the visual and density rules throughout `src/components/ui/` and `src/components/patterns/`, including framed titles, disclosure, tables, code, comments, board, controls, focus and overlays. Check prose, Markdown, chart marks, labels and tooltips on each surface.
  - [ ] Add typed status variants in `badge.tsx`, replace fixed hues in `alert.tsx`, and audit `toast.tsx` and pattern messages. Verify variants and caller overrides in colocated tests.
  - [ ] Update placement and indicators in `dropdown-menu.tsx`, `select.tsx` and `combobox.tsx`. Test explicit Select positioning, icon triggers, submenus, keyboard selection, long labels, RTL, collisions and popover separation.
  - [ ] Add independent controls to `.storybook/preview.ts` and exercise affected stories in all four combinations, including long titles, disabled and invalid states, all control sizes on fine and coarse pointers, caller sizing overrides, zoom and reduced motion.
  - [ ] Cover package cascade and browser output in `src/styles/__tests__/` and `src/browser/__tests__/`. Extend `tests/browser/` colour, focus, overlay, combobox and pattern tests for the spec scenarios. Replace assertions tied to shadow rings with checks of visible focus, preserving forced-colour and strict CSP coverage.
  - [ ] Update `README.md`, `docs/browser-modules.md`, `CLAUDE.md` and the implementation status in the theme spec. Reconcile the styling, content and control specs with the shipped changes and update the shadow and radius guidance in `.github/copilot-instructions.md`. Show first paint, switching and migration for both distributions. Regenerate utilities if affected, `llms.txt` and the browser size record. Verify the packaged CSS and browser stylesheet against the same fixtures.
