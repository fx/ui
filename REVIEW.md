# Review Rules

## Input Nobody Writes

Report a finding about a prop, name, value or style only if a page can plausibly have it and the types allow it. Do not report:

- values of different types in one field, such as `true` and `'true'`
- form fields with an empty or reserved name, such as `''` or `__proto__`
- a label of only spaces
- a clock at the Unix epoch
- limits that take tens of thousands of characters to reach

These are still findings, however unlikely the input:

- script or markup that gets through, or an address outside the allowed schemes
- a crash or a hang
- form input lost from a field with an ordinary name
- wrong handling of text, ids and addresses that come from users' data, such as an id with a stray percent sign
- wrong handling of values from the host theme, such as a translucent colour

If a case is on both lists, the second list wins: a crash caused by a field named `__proto__` is a finding. The one exception is users' data: a case from the first list does not become a finding only because the value comes from there.
