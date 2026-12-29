/* =====================================================================
   IZZY'S DONUT SHOP: THE RULES

   Everything about how the game plays is in this one file. Change a
   number or a name, save, refresh the browser, and the game uses it.
   ===================================================================== */

const SETTINGS = {

  // The pointer that shows what to tap next stays hidden until nobody has
  // tapped anything for this many seconds. "first" is for the very first two
  // customers, "later" is for everyone after that. Bigger means fewer hints.
  hintAfter: { first: 10, later: 20 },

  // How fast customers walk.
  customerSpeed: 3.6,


  /* ---- What's in the case --------------------------------------------
     There are ten trays, filled in this order, back row first. Change a
     name and its card follows. "ink" is the color of its numbers.

     mixups: flavors that look a lot alike from across the counter. Two
     from the same list never come up in the same problem. */

  flavors: [
    { id: 'glaze',      name: 'Glaze',         ink: '#B5731A' },
    { id: 'chocolate',  name: 'Chocolate',     ink: '#63331A' },
    { id: 'strawberry', name: 'Strawberry',    ink: '#D6336A' },
    { id: 'cake',       name: 'Cake',          ink: '#9A6A00' },
    { id: 'old',        name: 'Old Fashioned', ink: '#A2541B' },
    { id: 'sprinkles',  name: 'Sprinkles',     ink: '#12809E' },
    { id: 'blueberry',  name: 'Blueberry',     ink: '#4B45B8' },
    { id: 'maple',      name: 'Maple',         ink: '#9C5B22' },
    { id: 'fritter',    name: 'Apple Fritter', ink: '#B23A1E' },
    { id: 'oreo',       name: 'Oreo',          ink: '#3B3440' },
  ],
  mixups: [
    ['glaze', 'cake', 'old', 'maple', 'fritter'],
    ['chocolate', 'fritter'],
    ['sprinkles', 'oreo'],
  ],


  /* ---- How each day goes ----------------------------------------------
     A customer asks for 2 Strawberry and 3 Glaze. Izzy stacks them up,
     then taps how many. For taking away, the stack starts out too tall.
     There's no clock, and nobody ever leaves sad.

     Each line under "steps" is one step up the ladder, one day at a time.

     name   what the day is called
     add    the tallest stack for adding (5 means nothing goes over 5)
     take   the tallest stack for taking away
     help   'lots'    pictures in the bubble and a number beside every donut
            'some'    the same, but the numbers hide before the question
            'little'  numbers only, and she counts the donuts herself
            'none'    she answers first, then the stack shows if she's right
  */
  math: {
    customers: 5,        // how many come in each day
    pay: 25,             // cents for every stack, however many tries it takes
    firstTry: 5,         // a little extra for getting it right the first time
    moveUp: 4,           // this many right the first time: tomorrow is a step harder
    moveBack: 1,         // this many or fewer: tomorrow is a step easier

    steps: [
      { name: 'Little stacks',    add: 5,            help: 'lots'   },
      { name: 'Tall stacks',      add: 10,           help: 'lots'   },
      { name: 'Too tall!',        take: 5,           help: 'lots'   },
      { name: 'Way too tall!',    take: 10,          help: 'lots'   },
      { name: 'Up and down',      add: 10, take: 10, help: 'some'   },
      { name: 'Just the numbers', add: 10, take: 10, help: 'little' },
      { name: 'In your head',     add: 10, take: 10, help: 'none'   },
    ],
  },


  /* ---- What the money buys --------------------------------------------
     Prices are in cents. Take one out by putting // in front of its line. */

  decorations: [
    { id: 'sunflowers', name: 'Sunflowers',      price: 75  },
    { id: 'lights',     name: 'Donut lights',    price: 100 },
    { id: 'rug',        name: 'Braided rug',     price: 150 },
    { id: 'stools',     name: 'Donut stools',    price: 200 },
    { id: 'clock',      name: 'Cuckoo clock',    price: 225 },
    { id: 'gumballs',   name: 'Gumball machine', price: 250 },
    { id: 'record',     name: 'Record player',   price: 275 },
    { id: 'rocker',     name: 'Rocking chair',   price: 300 },
    { id: 'train',      name: 'Toy train',       price: 325 },
    { id: 'cat',        name: 'Shop cat',        price: 400 },
  ],


  /* ---- What people say ---------------------------------------------- */

  happyWords: ['Yum!', 'Mmm, warm!', 'Thank you, dear!', 'Best in town!', 'Golly, thanks!', 'Delicious!'],
  decorWords: ['Ooh, cozy!', 'I love it!', 'So cute!', 'It’s perfect!', 'Yay!'],
};
