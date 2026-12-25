# One command for every action

All a player can ask of a specialist is a `Command`, plain data checked by a schema. The same command is carried out at once, kept in a plan, or sent to the host of a shared game, and the whole state of a world is plain data too, so that saving, loading and handing a game over are the same operation.

The alternative, one method per ability as in the first steps, needed a second description of each action for plans and a third for the network.
