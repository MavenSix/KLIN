# KILN FC-1 checklist (round 0, written before any model code)

Two references. Pose A = the photo (opened, three-quarter, light grey seamless). Pose B = the exploded render.
Measured with scripts/measure.py (same threshold both images, 34 colour distance from the border median).

| Measured | Photo (A) | Exploded (B) |
|---|---|---|
| bbox w/h | 1.064 (bbox touches left edge, shadow likely inside, so treat as 1.0 to 1.1) | 0.789 |
| dark share of bbox (luma < 80) | 0.317 | 0.335 |
| dark share of object | 0.554 | 0.487 |
| light share of object (luma > 150) | 0.131 | 0.210 |
| vivid share of object (sat > 0.55) | 0.0056 | 0.0311 |
| dark centroid x,y in bbox | 0.455, 0.485 | 0.470, 0.517 |

Gate from the skill: dark share of bbox must reach 0.8 of the reference. A: >= 0.254. B: >= 0.268.

Lines, graded yes / partial / no against the picture, not against memory:

1. Pose A silhouette: bbox w/h between 0.95 and 1.20. Lid rises behind and to the left of the base, base long axis runs lower-left to upper-right.
2. Pose B silhouette: bbox w/h between 0.69 and 0.89. Ten separate layers on one vertical stack, top to bottom: lid shell and bezel, glass, LCD, display board, hinge with sleeves, keyboard, deck, mainboard, battery and drive, chassis.
3. Dark share of bbox >= 0.25 in A and >= 0.27 in B.
4. Lid: near-square slab, about 21 x 17.5 cm against a base of 26 x 19.8 cm (eyeball from the exploded view; perspective blocks a true measure). Bezel thick (bottom edge about 2.5 cm), screen about 16 x 12 cm, 8 visible screws, wordmark bottom centre, badge plate top right, ear bump top centre.
5. Hinge: one barrel across the lid width (about 0.9 of lid width), two accent sleeves at the ends, each about 2 cm long, two end brackets.
6. Keyboard: 6 rows, 12 to 14 keys on the long rows, about 70 keys in total, dark caps with pale legends, one accent trackpoint nub between G, H and B.
7. Deck: pale putty plastic, deep palm area about 45 percent of the base depth, a flat trackpad panel, one round optical joystick lens, one accent label plate, one accent latch at the front right edge.
8. Right module: 6-key pad above a square dial block with one round knob and one accent thumb tab.
9. Rugged parts: black slab on the left side taller than the base, black clip frame on the right edge, one lens barrel at the front (diameter about 5.4 cm, round, glossy glass), one flat strap looping out from the left and back to the lens barrel with 3 cable ties.
10. Internals in B: mainboard with one large square chip, about 20 small parts, one drive with a round platter, one battery slab, a flat flex cable from the display board.
11. Accent: one accent only (#F9824A for UI and labels, #FF6600 for the hot glow, #632A00 and #1A0800 for fill and screen ground). No green or red left anywhere in the swapped render. The green control must switch every accent part and nothing else.
12. NEVER: no SONY wordmark or any real brand text, no flat white background in the object, no light share above 0.30, no parts floating without a visible gap reason in A.
13. Density last: at least 140 separate meshes or instances in B (the reference shows more than 200 small parts).
