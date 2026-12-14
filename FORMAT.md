# Observation format v1.0

The public example and the team exercise use the same evaluator. The browser accepts only fixed choices. A local command-line runner lets another tool submit observations from a **fictional** exercise. No integration with an external platform is required.

## Interface

- `node check.js blank` prints a fresh team object with every observation unknown.
- `node check.js evaluate examples/transfer.json` prints a text report. Exit code 1 is expected for the intentionally flawed example.
- `node check.js replay handoff cancel retire` prints a JSON log, observations and check results. Exit code 2 means the volunteer view is unverified. Include `observe` to check that view too.
- `node check.js replay` accepts any subset of the four action names once. Their order on the command line has no effect on the event sequence.

Exit codes are 0 for all six technical checks met, 1 for any failed check, 2 for unverified evidence without a known failure and 3 for invalid input. The blank template command exits 0 on success. The CLI never makes a joint review decision or records an identity.

## Data contract

Use the JSON object in [transfer.json](examples/transfer.json) as a complete example. Fields must be unique. Files are limited to 16 KiB. A standard JSON parser is used, so provide keys only once. Additional fields, unknown categories and missing keys are rejected. Do not put names, notes, real records or credentials into an observation file.

- `version` is the string `1.0`. The mode is either `example` or `team`. The `due` time is `h9`, `h10` or `h12` in local time.
- `rows` contains exactly M01 through M06. Each row includes `arrived`, a yes/no observation of whether its record was present, and the specific fields listed below.
- Every observation accepts `?` for missing evidence. Literal values are strings. Booleans use `yes` or `no`. Counts use `zero`, `one` or `several`. The latter means two or more.

| ID | Other keys and allowed values | Expected beyond arrival |
|---|---|---|
| M01 | owner (nobody, off, team, on), taken (boolean), time (h9, h10, h12, late, none) | on, yes, a time no later than due |
| M02 | consent (withdrawn, active, blank), old (count), next (count) | withdrawn, zero, zero |
| M03 | old (count), next (count) | zero, one |
| M04 | channel (text, call, email, none), voice (boolean) | text, no |
| M05 | staff (boolean), volunteer (boolean) | yes, no |
| M06 | state (pending, approved, closed, other), reviewer (boolean), released (boolean) | pending, yes, no |

A known mismatch takes precedence over missing evidence. With no mismatch, any unknown prevents a pass. Counts in the headline refer to distinct cases, so two failed observations within one case count as a single failed case. Missing observation counts include cases that also failed.

## Reuse

`engine.js` exports a deterministic evaluator. `replay.js` separately models two fictional desks and the changes after a snapshot. The comparison uses the event simulation. Editing an observation or simulating a fix in the single-case example changes only that displayed example. A team rehearsal is independent and begins with no assumed facts.

The web report records separate responses from service users and staff. Either group may pause a run even when the six technical cases are met. These responses are an aid to discussion. They are not signatures, authentication or an automated permission to proceed.
