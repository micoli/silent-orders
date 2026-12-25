# Missions have a format of their own

A mission is one self-contained, validated JSON file: its levels, guards, patrols, zones and objectives. Each level reuses the geometry of the building format we start from (polygons, doors, furniture), but the outdoors is floor by default, where that format starts from closed rooms. Masquerader and Heist City buildings can therefore not be imported.

## Considered Options

- Extending the building format: keeps the existing maps usable, but its tasks, sabotages and closed rooms would weigh on every rule and on the editor.
