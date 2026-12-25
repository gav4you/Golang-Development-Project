# EXP-016 • 17 December 2026 • Ordered writes after a lost reply
A1 / R1 / B1 remain open. This addresses server writes left unresolved by EXP-011 and EXP-015. Discarding an obsolete drawing does not cancel a database mutation.

## Prototype decision
Offer one outstanding edit per server-issued stream. Save its entire envelope before sending. Expose submit(add) and explicit resume(). Keep the ordinary transport's no-automatic-POST-retry behavior. Keep the original scene, endpoint, stream, operation ID, decimal sequence, arguments and predecessor fixed through recovery. A lost response leaves the outcome uncertain. Avoid assigning a new number to the operation.

On the server check permission before returning any cached result. Persist the mutation and the last sequence, original command identity, compact result and next token together. On an exact repeat return that result even if the scene has since changed. A different intent or arguments for that number conflicts. An older sequence needs reconciliation. Require the previous reply's opaque value before advancing beyond the first sequence. Reject direct reuse of the latest intent. The token checks continuity only. It neither authenticates a writer nor proves that the reply was saved. Scope streams to account, resource and method, permanently retire their identifiers and enforce a lifetime and resource policy before adoption.

## Measured locally
Node 24.24.0 ran the unchanged EXP-009 transport against Python 3.12.16 and SQLite 3.55.0 on loopback. The lab v0.2 transport is included as original.mjs. The two existing suites reported 12 cases each. Three final trials matched after omitting random token values and normalizing which concurrent caller won. exploratory.json captures the earlier unguarded run.

Each cell is the number of committed additions after a forced process exit, restart and one explicit resubmission. The expected number is one. The mutation adds 7. See trial1.json for durable state on recovery and after resubmission.

| Receipt strategy | Before mutation | After mutation | After receipt write, before its commit | After commit, before reply | Lost reply then clear disposable receipts |
|---|---:|---:|---:|---:|---:|
| Separate transaction | 1 | 2 | 2 | 1 | 2 |
| Atomic, disposable | 1 | 1 | 1 | 1 | 2 |
| Atomic, retained head | 1 | 1 | 1 | 1 | 1 |
| Retained head with predecessor check | 1 | 1 | 1 | 1 | 1 |

The split arm commits its mutation before the second fault point. The others still have an open transaction. Eviction is explicit deletion on restart for the two disposable designs. Retained heads survive by design. Never infer equivalent behavior after losing the head itself. Abrupt exits use os._exit(71) in a dedicated lab server and require a client transport error and a matching child exit. No power loss or mid-fsync event was simulated.

## Counterexamples
- A body-only comparison returned the first operation's receipt for a distinct intent with identical arguments. The intent-aware version returned 409. Concurrent identical calls produced one effect. Two contenders for the same next number received one success and one conflict. The test also covered a gap, retirement, separate streams, changed arguments, a historical response and adjacent string sequences above the JS safe integer range.
- Blindly advancing after a lost reply duplicated the edit with a plain sequence counter. The guarded variant rejected missing, stale and cross-stream predecessors. After another lost reply, 16 concurrent explicit retries of the second command returned the same receipt. The first number then produced 410. These are fixture-specific HTTP choices.
- The latest receipt cannot identify every past intention. Reissuing an older intent with a valid new predecessor two steps later applied it again. This invalidates a general exactly-once claim. Use a durable business uniqueness constraint where the domain requires one. External effects require their own coordination.
- The writer fixture injected storage failure before submission (zero effects) and after receiving the response (one effect). Recreating the writer from its file and resuming recovered revision 1. A deliberate new addition of the same amount then produced revision 2. All three client runs matched. The fixture uses single-writer file replacement without fsync. No tab coordination or physical crash durability was demonstrated.

## Replay and limits
Run sh verify.sh from the extracted directory with matching Linux tools. The run uses scratch databases and local ephemeral ports only. Node and Python are lab tools. stream.mjs uses standard JavaScript, a supplied synchronous store and the reference fetch client. No ordinary build dependency was added. Do not deploy this test server. It accepts controlled fixtures and simulates one principal, one scene and a registry of active streams. It does not implement login, token privacy policy, network hardening or real access control. The on-disk state is per test. SQLite uses rollback journals, synchronous FULL and BEGIN IMMEDIATE. Contention and lock failure still need a production policy.

Next use an asynchronous IndexedDB transaction with two tabs and a native Go endpoint. Force a tab exit before local acknowledgement and test server-restored snapshots, access revocation and stream retirement. Reject any second mutation for an unchanged envelope, false success, wrong replay, unauthorized disclosure or silent resubmission of an unresolved edit. Store recovery cannot assume a missing client record means a new session.

## Closest prior art and primary sources checked 17 December 2026
- [RFC 9110 §9.2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2) on retry semantics and [§13.1.1](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.1) on conditional writes.
- [NFSv4.1 RFC 8881 §2.10.6](https://www.rfc-editor.org/rfc/rfc8881.html#section-2.10.6) uses slots, sequence numbers and cached replies. [RIFL, SOSP 2015](https://web.stanford.edu/~ouster/cgi-bin/papers/rifl.pdf) couples completion records to mutations.
- [RFC 9175 §2](https://www.rfc-editor.org/rfc/rfc9175.html#section-2) uses a response challenge echoed by the requester. The fixture uses a per-stream predecessor for a different purpose. No claim of novelty or protocol compatibility.
- [Stripe API v1](https://docs.stripe.com/api/idempotent_requests) documents reuse after key removal. This test used no external service and modeled immediate removal.
- [SQLite transactions](https://www.sqlite.org/lang_transaction.html) and [atomic commit](https://www.sqlite.org/atomiccommit.html).
