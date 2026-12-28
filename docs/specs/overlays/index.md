# Overlays and notifications

## Overview

Overlays include modal dialogs, edge sheets, menus, contextual help and transient notifications. The host controls the lifetime of a confirmation.

## Requirements

### Dialog and sheet overflow

Dialogs and sheets MUST scroll long content independently of the optional corner close button. Sheets default to the right and support all four edges. Unless the caller overrides initial focus or content already has focus, overflowing content takes focus at its beginning. Touch opening also favours content over text inputs.

#### Scenario: Reopen a long dialog

**GIVEN** a long dialog previously scrolled to its end, **WHEN** it opens again with default focus handling, **THEN** the start is visible and the close button stays in reach while scrolling.

### Confirmation

A confirmation MUST ignore outside clicks and call `onConfirm` without closing itself. Escape normally requests dismissal. While pending it blocks dismissal and both actions and hides its close button. A new error describes the dialog, appears as an alert and scrolls into view. Actions stay outside the scrolling body.

#### Scenario: Wait for a save

**GIVEN** a caller that sets pending after confirmation, **WHEN** the user presses Escape and tries to confirm again, **THEN** the dialog stays open and no second confirmation occurs.

### Anchored popups

A popover MUST position against its mounted anchor and fall back to its trigger when the anchor disappears. A tooltip trigger delay, including zero, takes priority over tooltip and provider delays. Nested menu portals leave the parent menu reachable by pointer outside the submenu.

#### Scenario: Replace an anchor

**GIVEN** an open popover with a separate anchor, **WHEN** the caller removes the anchor, **THEN** the trigger becomes the positioning reference.

### Toast identity

`toast()` MUST return an ID and queue calls before the toaster mounts. Reusing an ID replaces the queued or open notification, clearing omitted options. `toast.close(id)` closes that notification and `toast.close()` closes all, including queued notifications.

#### Scenario: Update before mount

**GIVEN** a queued toast with a Retry action, **WHEN** the caller replaces it under the same ID with “Saved” and mounts the toaster, **THEN** only “Saved” appears, without Retry.

### Toast actions

The toaster MUST default to three visible notifications and a 5,000 ms timeout. An individual timeout wins and zero disables automatic dismissal. High priority announces immediately. An action closes its notification unless its handler prevents the default.

#### Scenario: Keep an action available

**GIVEN** a persistent notification, **WHEN** the action handler calls `preventDefault()`, **THEN** the notification stays open.

## References

[Browser overlay tests](../../../tests/browser/overlays.pw.ts) · [Component tests](../../../src/components/ui/__tests__/) · [Toast API](../../manual/components.md#toasts)

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Documented the shipped behaviour in 2.6.0 | — |
