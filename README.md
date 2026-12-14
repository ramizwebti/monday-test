# The Monday Test

**Six records made it through a software switch. Who still gets a callback?**

[Try the rehearsal](https://ramizwebti.github.io/monday-test/) · [Field guide](FIELD-GUIDE.md) · [Observation format](FORMAT.md) · [MIT license](LICENSE)

A small nonprofit changes software on Friday. Its new queue has every row. On Monday one task has no owner, another person has withdrawn permission, and two desks are preparing the same call. A volunteer’s view of a private note has never been checked.

This prototype lets a team rehearse that first shift with six fictional records. It also works on paper. The tool makes no calls, sends no messages and needs no login, uploaded case files, API keys or model subscriptions.

## See it in a minute

1. Click **Compare runs**. The two runs start from the same six records. Changing how the handoff works changes the outcomes.
2. Turn on the volunteer check. Leave the other three actions on. The last unknown becomes an observed result.
3. Close the comparison. Choose **Withdrawn permission** and **Change observations**. Mark the new record as withdrawn. Leave its reminder active. The check still fails.
4. Open **Team rehearsal** to start with 21 unanswered observations. Two groups can independently pause the exercise. A person decides what to do next.

| Simulated handoff | Arrived | Failed | Unverified | Met |
| --- | ---: | ---: | ---: | ---: |
| Copy only | 6 | 3 | 1 | 2 |
| Reassign, cancel, retire the duplicate | 6 | 0 | 1 | 5 |
| Also check the volunteer view | 6 | 0 | 0 | 6 |

These results come from synthetic examples. They measure how the rules behave. They say nothing about how often a nonprofit encounters these problems.

## Run locally

Open `index.html` next to `engine.js`, `replay.js`, `app.js` and `style.css` in a modern browser. The site uses ordinary HTML, CSS and JavaScript. There is no build step. For a local server, from this directory run `python3 -m http.server 8080 --bind 127.0.0.1` and open `http://127.0.0.1:8080`.

The rule engine and command-line examples run on Node.js 20 or newer with no package installation.

```sh
node --test test/monday.test.js
node check.js evaluate examples/reconciled.json
node check.js replay handoff cancel retire observe
```

The [format guide](FORMAT.md) explains how a second implementation can produce the same observations. The tests include all 16 combinations of the four handoff actions and 717 possible observation combinations across individual cases at the default deadline.

## What this tests

- The handoff of an open task, including acknowledgment and the promised time.
- Permission withdrawn after a snapshot, with both queues checked.
- Duplicate follow-ups across an old desk and a new desk.
- A preferred channel, including fallback behavior.
- Whether the right people can see a synthetic note and others cannot.
- Whether an approval is still pending after transfer.

An unobserved condition stays unknown. One known failure is enough to fail the affected check. Either group can pause the run. A pause takes priority in the headline and the report. Changing a condition reopens any clear reviews while preserving existing pauses.

## Boundaries

Only use fictitious records in a training environment with outbound communication disabled, or do a paper exercise. A reviewer selects observations. The prototype cannot inspect a live account or verify that a report is accurate. Its six cases do not certify service continuity, privacy, accessibility, compliance or a migration. It cannot approve a cutover.

The web app keeps selections in the current tab’s memory. No telemetry, file inputs or background data transfers are implemented. Loading the public site makes ordinary requests to GitHub Pages. Opening a link, printing or copying a report takes information outside the app. Reloading clears the work.

## Origins and credit

The exercise draws on [Inform USA’s follow-up standards, section 4](https://www.informusa.org/standards), [CiviCRM’s description of case activities](https://docs.civicrm.org/user/en/latest/case-management/what-you-need-to-know/), and [Rami Zwebti’s comments on switching costs](https://www.techopedia.com/how-hard-is-it-for-businesses-to-break-away-from-microsofts-software-ecosystem). The cases are original, fictional exercises. No affiliation or endorsement is implied.

[ExitCanary](https://github.com/pakales/exitcanary) is a related project for checking the contents of an export. This experiment starts with the next shift and asks what people can actually do, including when a preference has changed since the copy.

Prepared for Rami Zwebti with OpenAI Codex. AI assisted with research, concept development, code, synthetic scenarios, tests and documentation. No real deployment, pilot or partner is represented here.
