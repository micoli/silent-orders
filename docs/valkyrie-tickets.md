# The Valkyrie mission: tickets

What is left of [dogs.md](dogs.md), "The mission". Waves run one after the other; the tickets of a wave run in parallel.

| Ticket | Wave | Owns | Done when |
|---|---|---|---|
| T1 Officers' arrival and the 20 s fuse | 1 | `src/shared` | A mission can start a 20 s fuse when an officer comes into the room, blow the laid bomb, and be lost if it is not laid. Tested. |
| T2 The simulated player throws steaks | 1 | `src/playtest`, walkthrough steps | A walkthrough can put a dog to sleep with a steak and take more steaks, and the player wins a small mission that needs it. Tested. |
| T3 Mission tooling | 1 | `tools/missions` (but walkthrough steps) | A definition can have a dog handler, dogs and their steaks; the README says how. Tested. |
| T4 Definition and evolved variant | 2 | `tools/missions/definitions`, variants | The 80 × 60 mission and its variant win the quick runs. |
| T5 Proof and ranking | 3 | generated mission files | Full proof of both, ranked, tests and lint pass. |
