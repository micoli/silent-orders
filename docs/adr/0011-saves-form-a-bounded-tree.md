# Saves form a bounded tree

Each save remembers the save the mission was being played from. Loading an older one and saving again starts a branch, so nothing is ever overwritten and players sort nothing by hand. A mission has one tree, which outlives a restart, a defeat and a victory.

A tree keeps at most 20 named and 10 automatic saves. The host of a shared game sends the whole game to its successor every two seconds or so, saves included, so that the tree survives a host who disappears: it cannot grow without end. The oldest automatic save makes room for a new one and its children move up to its parent. A named save is never removed unasked: past 20, saving is refused.

A single slot, or a flat list, would be simpler, but would lose which attempt led where. Keeping the saves of a shared game on each player's device would lift the limit, but no two players would then be sure to vote for the same thing.
