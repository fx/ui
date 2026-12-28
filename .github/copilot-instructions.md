# PR Review

## Task Cross-Reference

Cross-reference every PR against task lists in `docs/changes/` and `docs/tasks.md`. If the PR completes work tracked in those files, the task checkboxes MUST be updated in this same PR. Request changes if missing.

---

# Copilot Instructions

## PR Review Checklist (CRITICAL)

- **Husky v9 hooks**: `.husky/pre-commit` does NOT need a shebang line. Husky v9 uses a different execution model where hook files contain just the commands to run (e.g., `npx lint-staged`). Do not flag missing shebangs in `.husky/` files.
- **No decorative shadows**: Popups are set apart by their edge (`border-popover-border`) and, in the theme `flat`, by their fill. Flag new `shadow-*` classes. Forced colours remove fills and shadows, so every popup needs a border.
- **`rounded-*` classes are intentional**: `--radius` is 0 in the theme `webtui` and 0.25rem in `flat`, so a class such as `rounded-md` draws square corners in one and small ones in the other. Do not flag them as needing removal, and flag fixed corners such as `rounded-full` or `rounded-[4px]` on surfaces and controls.
- **Base UI Checkbox `checked` is `boolean`, not `boolean | 'mixed'`**: Base UI uses a separate `indeterminate` prop for the mixed/indeterminate state. Do not suggest handling `checked="mixed"` — that is a Radix API pattern, not Base UI.
