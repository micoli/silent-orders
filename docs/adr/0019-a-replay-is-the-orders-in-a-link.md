# A replay is the orders, and travels in the link

A replay keeps what the player asked for and at which tick, and the game does it all again. Its link holds all of it after the `#`, compressed: the game is a static site, which stores nothing and receives nothing. A save keeps the orders that led to it, so that a game resumed or reloaded can still be replayed.

Recording the state of the world would survive a change of the rules, but would be far too big for a link. As it is, a release which changes the rules or a map can send an old replay astray. It is played all the same, and told as coming from an earlier version when it does not end in victory at the recorded tick.

Only games played alone are recorded: in a shared game only the host knows all the orders.
