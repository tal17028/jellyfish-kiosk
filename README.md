# Jellyfish Exhibit Kiosk

Static touchscreen kiosk with a title screen, a challenge selection screen, and
three games: Jellyfish Explorer, Detective, and Scientist.

Open index.html in a full-screen browser or serve this folder locally with
`python -m http.server 4173` and open http://localhost:4173.

Choose Start to reach the selection screen and Home to return to the title.
The kiosk returns to the title after 60 seconds of inactivity.

In Explorer, drag the jellyfish anywhere in the upper part of the playfield.
Catch food with the trailing tentacles. Plankton adds 1–3 points and rubbish
subtracts 1–3 points, down to zero.
Reach 20 points to win. Adjust `EXPLORER_GOAL` in `explorer.js` to tune the target.
After winning, tap Continue for the exhibit tank card or Play again for a fresh round.
The finish card shows [Dan90266's Pacific sea nettle photograph](https://commons.wikimedia.org/wiki/File:Jelly_cc11.jpg)
under [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) and a
[jellyfish photograph supplied from Animal Fact Guide](https://animalfactguide.com/wp-content/uploads/2024/10/jellyfish1.jpg).

In Detective, drag to swim as a moon jellyfish and dodge sea turtles for
20 seconds. The jellyfish starts with three lives. The intro asks which
animal eats jellyfish using the three supplied wildlife photographs.
After winning, tap Continue for facts about leatherback turtles and jellyfish.

Scientist opens with a true-or-false question about bioluminescence. In the
game, drag anywhere in the playfield to guide a glowing jellyfish
through a dark maze. Only the area around the jellyfish is visible. Reach the
jellyfish bloom to win. Each round randomly picks one of six layouts and skips the
previous layout.
After finding the bloom, tap Continue to learn how some jellyfish can make
light without a brain.

The Scientist quiz uses the [jellyfish photograph supplied for the exhibit](https://media.hswstatic.com/eyJidWNrZXQiOiJjb250ZW50Lmhzd3N0YXRpYy5jb20iLCJrZXkiOiJnaWZcL3NodXR0ZXJzdG9jay0yNTUzMDg0MDU1LmpwZyIsImVkaXRzIjp7InJlc2l6ZSI6eyJ3aWR0aCI6ODI4fX19).
