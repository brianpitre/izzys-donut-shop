# Izzy's Donut Shop

**Play it: https://brianpitre.github.io/izzys-donut-shop/**

A browser game for practicing adding and taking away with numbers 1 to 10, set in an old-fashioned mom-and-pop donut shop. Izzy is the baker.

Its neighbor is [Izzy's Ice Cream Shop](https://brianpitre.github.io/izzys-ice-cream-shop/), and they share a street at [Izzy's Games](https://brianpitre.github.io/izzys-games/).

It plays on a computer, a tablet or a phone, with a mouse or a finger. There is nothing to install.

## The donuts

Glaze, Chocolate, Strawberry, Cake, Old Fashioned, Sprinkles, Blueberry, Maple, Apple Fritter and Oreo.

## How to play

1. Look at the numbers above the customer's head.
2. To add, tap the trays and stack the donuts. To take away, tap the stack and donuts come off. Izzy eats the extras.
3. Tap how many donuts there are.

The donuts count out loud in the voice built into the device. After a wrong answer they all count together, and then it's time for another try. There's no clock, and nobody leaves sad.

There are seven levels. They start with adding up to 5 and end with working out the answer before the stack is built. Four right on the first try moves up a level the next day. "Pick a level" on the day's card jumps to any of them.

If nobody taps for a while, a pointer shows what to do next.

The money goes in a piggy bank and buys decorations for the shop: a gumball machine, a toy train, a shop cat and more.

## Run it on your own computer

Download the files and open `index.html` in Chrome or Safari. It needs the internet, because it loads three.js and its fonts as it opens.

Progress is saved in the browser it's played in, so it doesn't follow you to another device.

## Change how it plays

Open `js/settings.js`. The flavors, the levels, the prices, the hints and the decorations are all there, with a note beside each one. Save, refresh the page, and the game uses it.

## What's in the code

Plain JavaScript, with no build step.

| File | What it holds |
| --- | --- |
| `js/settings.js` | The rules, the flavors, the levels and the prices |
| `js/kit.js` | Small helpers for building shapes |
| `js/donuts.js` | The ten donuts |
| `js/people.js` | Izzy and her customers |
| `js/shop.js` | The building, the counter and the trays, in a wide and a tall floor plan |
| `js/decor.js` | The decorations |
| `js/sound.js` | The music and every sound, made by the browser as you play |
| `js/towers.js` | The stacks, the sums and the counting |
| `js/game.js` | The start screen, the customers, the camera and the money |

Drawn with [three.js](https://threejs.org). The fonts are Lobster, Corben and Nunito, from [Google Fonts](https://fonts.google.com).
