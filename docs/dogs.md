# Dogs and the dog handler: specification

Status: dogs, the dog handler, the test draft (`/?draft=kennel` in development) and the mission (`valkyrie`, with its evolved variant) are built. Extends [spec.md](spec.md). Numbers are starting points, to be tuned by playing.

## The dog handler

A seventh specialist, in 1943, the Cold War and the 2020s, playable only in a mission that has dogs.

| Ability | Notes |
|---|---|
| Crawl, take | As the others |
| Steak | Thrown up to 8 cells, over fences and low cover |
| Stun, tie, gag | On guards, their handlers included |
| Carry | Bodies of guards and sleeping dogs |

No knife, no firearm.

## Dogs

- Whoever carries people, infiltrator or dog handler, carries a sleeping dog.
- A dog follows its handler, a guard. It stays by them once they are neutralised, and goes on watching.
- It cannot be killed, stunned or tied. It does not bite.
- Vision cone of 180°: crawling specialists are seen up to 12 cells, standing ones up to 15. Walls block it. Uniforms do not fool a dog.
- Beyond 6 cells, it takes 4 seconds to recognise someone; closer, half a second.
- When it spots someone, it barks: its handler and the guards nearby are alerted.
- Drawn in six poses, set by `src/game/dogPose.ts`: idle, walking, sitting after three still seconds, attacking when alert, eating a steak, asleep. `npm run glb-viewer` plays them.
- Its bark is cut from a CC0 recording; the dog handler speaks with the Kokoro voice bm_lewis.

## Steak

- The nearest dog within 12 cells of the steak smells it, unless it is on alert. One steak puts one dog to sleep.
- The smell passes fences, not walls or closed doors: the dog needs a way to the steak.
- The dog leaves its handler, who lets it go. On its way it sees nobody. It eats for 3 s, then sleeps until the end of the mission.
- A guard who sees a sleeping dog gives the alert, as for a body.

In a walkthrough, `{ "who": "handler", "steak": 0 }` has the simulated player put a dog to sleep unseen; the number is the place of the dog in `dogs`.

## Supplies

Steaks are a supply of the dog handler, like traps for the sapper. More can be taken on the map.

## The mission

1943, about 30 minutes, hard. 80 × 60, forest: guard post, barracks camp, conference hut. About 22 guards and 5 dogs, two ways between the areas.

- Team: spy, sapper, infiltrator, technician, dog handler.
- 5 steaks at the start, 2 in the kitchen of the camp.
- Objectives: get the bomb; get the uniform and the pass; cut the telephone exchange, kept by dog handlers; lay the bomb (the meeting moves from the bunker to the wooden hut); leave by another way.
- The 20 s fuse starts when the officers come in. If the bomb is not laid by then, the mission is lost.
- In the definition, an event with a `guard` trigger (an officer walks into the zone) and a `fuse` effect on the bomb objective. The mission is lost if that officer is neutralised before getting there. See [the authoring guide](../tools/missions/README.md#timed-charges-and-awaited-guards).
- The Führer always survives: the radio announces it and the camp goes on alert. Reference to the plot of 20 July 1944.
- Evolved variant: reinforcements, relief, moved extraction.
