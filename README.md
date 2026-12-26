# HowFar

**See the month your study money runs out, before you move.**

Try it: https://vladislav-pipka.github.io/howfar/

Most budget pages give one number for a year. That number hides the problem. A student pays the deposit, the ticket and the tuition in the first weeks, but the first pay and the first grant come months later. HowFar goes through the studies month by month and shows the exact month when the money ends.

## What it does

- **A road sign with five choices**: Riga with parents, Riga in a dorm, Tallinn, Nijmegen and Aarhus. It shows months instead of kilometres.
- **A chart of the money left**, with the deposit, the tuition, the first pay and the grant on it.
- **Ways to reach graduation**: how much more savings, how much more help a month, or how many hours of work. Each one is enough alone.
- **A test with bad luck**: a late job, higher rent, a sudden bill.
- **Working hours from 0 to 20**. In Denmark and the Netherlands an EU student who works enough hours can ask for a state grant, so one more hour a week can change a lot.
- **USA**: pick a real college and major. The yearly price and the grants come from the [GradBuddy](https://gradbuddy.io) Plan API, and HowFar turns them into months.
- **Every number has a source** or is marked "Our estimate". You can type your own numbers over ours.

## How to run it

There is no build step and nothing to install.

```
npm start        # then open http://localhost:8080
npm test         # needs Node 20 or newer
```

## How it works

```
money left = money before + help from home + pay after tax + grant - living costs - tuition
```

| File | What is in it |
| --- | --- |
| `js/engine.js` | The model: months, ways to fix, bad surprises, working hours |
| `js/places.js` | Prices, pay, grants and their sources |
| `js/us.js` | The GradBuddy API and the change from years to months |
| `js/example.js` | One saved API answer, shown with a label if the API cannot be reached |
| `js/road.js` | The chart (plain SVG) |
| `js/app.js` | The page |
| `tests/` | Tests with small numbers that can be checked by hand |

## What it cannot do

- It is a plan, not a promise. Real rent and a real job can be different.
- Prices, pay and grants grow by 3% a year in the model. The share of pay left after tax is our estimate.
- The working hours rule for the grants is simple here. The real decision is made by the grant office of the country.
- It is made for EU citizens in the European part.
- It does not count summer jobs or the deposit that you may get back.

Prices were checked on 26 December 2026.

## How AI was used

We say this openly, because it is a big part of the project. The idea, the code, the tests, the texts, the demo video and the search for prices were made with Claude, an AI model by Anthropic. Vladislavs decided to build it and is responsible for it. Commits made with Claude are marked with `Co-Authored-By: Claude`.

## Licence

Code: MIT. The Overpass font in `fonts/` is under the SIL Open Font License.
