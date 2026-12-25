# Sounds are told from the state, and never change it

What a player hears is worked out on their own machine, by comparing the state of the world with the one before it. The rules know nothing about it, and nothing is sent for it: guests already receive the state ([ADR 0009](0009-guests-receive-the-state-not-the-orders.md)). A **noise** remains what guards hear, and belongs to the rules; a **sound** is what players hear.

## Considered Options

- Events sent by the host for each sound: simpler to read, but one more thing to send, to lose, and to keep in step with the state.
- Sounds that also matter to the guards, such as an owl that covers steps: every mission would have to be proved again ([ADR 0010](0010-missions-are-proved-by-a-simulated-player.md)).

## Consequences

- Two players may hear different variants of a sound, or of a guard's words.
- What the state does not show cannot be heard.
- A guard out of sight is heard near a specialist, which tells players something. The game must stay playable without sound, so nothing may depend on it.
