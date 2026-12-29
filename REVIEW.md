# Review Rules

## Input Nobody Writes

Report a finding about a prop, name, value or style only if a page can plausibly have it and the types allow it. Do not report:

- values of different types in one field, such as `true` and `'true'`
- form fields with an empty or reserved name, such as `''` or `__proto__`
- a label of only spaces
- a clock at the Unix epoch
- limits that take tens of thousands of characters to reach

These are still findings, however unlikely the input:

- a security or privacy problem, such as script or markup that gets through, an address outside the allowed schemes, or a request to another host that the page did not ask for
- a crash or a hang
- form input lost from a field with an ordinary name
- a broken promise of the documentation about that very input, such as text that disappears above a documented length limit instead of showing unformatted
- wrong handling of text, ids and addresses that come from users' data, such as an id with a stray percent sign
- wrong handling of values from the host theme, such as a translucent colour

If a case is on both lists, the second list wins: a crash caused by a field named `__proto__` is a finding. That a value comes from users' data does not by itself make a case from the first list a finding.
