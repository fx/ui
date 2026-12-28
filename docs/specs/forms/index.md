# Form dialogs

## Overview

A form dialog builds an editor from [field definitions](../../../README.md#patterns). The application supplies defaults, handles saving and can control opening.

## Requirements

### Initial values

Each opening MUST start from the defaults for that opening. A disabled field skips validation and submits its default even after an earlier edit. Text, date and local datetime values are strings, an empty number is null, a checkbox is boolean, a single select uses an empty string for no value and multiple selection returns a list. Custom controls supply their own value.

#### Scenario: Disable an edited field

**GIVEN** an initial quantity of 3, **WHEN** the user changes it to 4 and the host disables the field before submission, **THEN** the submitted quantity is 3.

### Validation and correction

Invalid fields MUST block submission. A required checkbox needs a check. Field errors describe their control. An error action can set a replacement and return focus to the field without clearing other field errors. Submitting a nested form does not submit its enclosing dialog.

#### Scenario: Correct one field

**GIVEN** two field errors from the server, **WHEN** the user accepts a suggested replacement for one, **THEN** that field is checked again and the other message remains.

### Saving

While a submission is pending, the dialog MUST block duplicate submissions and user dismissal. Success requests closure. Returned field messages or a thrown error keep the form open. A late result after parent closure cannot change the next form.

#### Scenario: Reject a save

**GIVEN** an open form with edits, **WHEN** the save rejects with an error message, **THEN** the message appears above the actions and the user can correct the values and retry.

### Discarding edits

Outside presses MUST leave the form open. With `confirmDiscard` enabled, Cancel, Escape and the close button ask before discarding changed enabled values. Incomplete date or number input counts as changed. Returning to the initial value removes that reason to ask.

#### Scenario: Keep editing

**GIVEN** a changed field and discard confirmation enabled, **WHEN** the user presses Escape and chooses Keep editing, **THEN** the question closes and the edited value remains.

## References

[Form tests](../../../src/components/patterns/__tests__/form-dialog.test.tsx) · [Dialog behaviour](../overlays/index.md)

## Changelog

| Date | Change | Document |
| --- | --- | --- |
| 2026-12-27 | Documented the shipped behaviour in 2.6.0 | — |
