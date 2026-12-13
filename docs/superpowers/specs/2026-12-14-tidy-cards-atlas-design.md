# Tidy the Cards tab and the Atlas

The user's feedback: the Atlas globe is "barely visible" behind text, buttons
and the species slider, and the Cards tab "lost the reason it had": the binder
got buried under Today, Big ideas and two game cards.

## Approaches (user picked A)
- **A. A switch at the top of Cards: "My cards | Learn & play".** One tap
  away, no new tab, each side has one job.
- B. A "Learn & play" card on Cards home opening its own page: tidiest
  binder, but games one step further away.
- C. Its own tab: most findable, but would replace Shop or Ranger (six tabs
  around the raised Scan button is too many).

## Design
**Cards, My cards:** title and count, Today as one line (the newest item; tap
"+N more" to expand), the habitat set rows, the collected grid, and the
first-animal box when you have none.

**Cards, Learn & play:** Games (Where next? with your stars, Head to head
when you own a card), Big ideas (topic tiles), and "Quizzes to try": your
animals whose species quiz you haven't passed, each opening its species page.
`/cards?view=play` opens this side directly.

**Atlas:** the globe almost edge to edge.
- Top: one small title pill and one "more" button that opens the map
  settings sheet, which now also holds Share.
- Bottom: a single "Browse species" button; the species slider panel slides up
  only when it's tapped, with a close button.
- Tapping an animal on the globe shows a small card (photo, name, species,
  "Journey") instead of jumping straight to the tracking screen.

## Left to the builder
Exact spacing, the segmented control's look (theme tokens, darker bottom
edge like other pressables), and animation.
