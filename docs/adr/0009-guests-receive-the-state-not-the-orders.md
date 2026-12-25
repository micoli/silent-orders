# Guests receive the state, not the orders

The host sends the state of the world up to 20 times a second, compressed, and guests only draw it. An order is first tried on the guest's own copy, which tells at once whether it is possible, and then sent to the host, whose answer replaces that copy.

Sending only the orders and simulating on every machine would use far less bandwidth. It would also need identical arithmetic in every browser and a way to repair a machine that drifts, and a late or returning player would still need the whole state.
