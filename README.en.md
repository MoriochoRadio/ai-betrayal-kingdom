<img src="docs/readme/banner_en.jpg" width="100%" alt="ai-betrayal-kingdom, Kingdom of Betrayal: AI kings learn pacts and treachery. Solo personal project, Dec 2026, built with an AI coding tool (Claude). 144 genes (one king's small neural net), 8 of 12 worlds (kept over half of possible pacts), 57% to 83% (pacts kept when drought years go from 5% to 60%). On the right, a patchwork map joined by red stitches, with six kings">

<div align="center">

![JavaScript](https://img.shields.io/badge/JavaScript-no_external_libraries-F7DF1E?logo=javascript&logoColor=black) ![C](https://img.shields.io/badge/C-rules_·_brains_·_evolution-A8B9CC?logo=c&logoColor=black) ![WebAssembly](https://img.shields.io/badge/WebAssembly-runs_in_the_browser-654FF0?logo=webassembly&logoColor=white) ![SVG](https://img.shields.io/badge/SVG-patchwork_map-FFB13B?logo=svg&logoColor=black) ![Node.js](https://img.shields.io/badge/Node.js-built--in_test_runner-339933?logo=nodedotjs&logoColor=white) ![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-deployed-222222?logo=github&logoColor=white)

**Play it → [moriochoradio.github.io/ai-betrayal-kingdom](https://moriochoradio.github.io/ai-betrayal-kingdom/)** (UI in Korean)

[한국어](README.md) | **English**

</div>

> [!IMPORTANT]
> A solo personal project built with an AI coding tool (Claude). What I did and what AI did are listed [below](#work-split-with-ai). The kings' behavior is learned, but the learning setup and the numbers of the game were chosen by its makers, and some devices were added to help cooperation grow. No outside AI service is used.

## At a glance

<table>
<tr><th width="130" align="left">Intent</th><td>A game for watching when AI kings with no written strategy keep a promise and when they betray it, while you change the rules</td></tr>
<tr><th align="left">Period · Team</th><td>Dec 30 – 31, 2026 · solo (15 commits before this cleanup)</td></tr>
<tr><th align="left">Stack</th><td>JavaScript (no external libraries) · rules and evolution in C compiled to WebAssembly · SVG map · web workers · Node.js built-in test runner · GitHub Pages</td></tr>
<tr><th align="left">My role</th><td><b>Picked this game from the candidates AI proposed, created the public repository, turned on GitHub Pages to deploy it</b></td></tr>
<tr><th align="left">Key results</th><td>Of twelve worlds raised for 600 generations under the same rules, <b>8</b> kept over half of all possible pacts between neighbors, and in 2 nearly everyone shut the door<br>Raising drought years from 5% to 60% raised pacts kept <b>from 57% to 83%</b> (average of 24 runs: twelve worlds × two)<br>Without the help that makes kings imitate the richest village, pacts kept fell <b>from 61% to 26%</b> (400 generations from newborn kings, twelve worlds each)</td></tr>
</table>

<p align="center"><a href="#1-why-i-built-it">Why I built it</a> · <a href="#2-what-it-does">What it does</a> · <a href="#3-how-i-built-it">How I built it</a> · <a href="#4-results-and-limits">Results and limits</a> · <a href="#5-review">Review</a> · <a href="#code-and-running-it">Code and running it</a></p>

## 1. Why I built it

Whether promise-keepers or promise-breakers survive depends on the rules. This game lets you change those rules by hand and then play against the kings of the changed world.

| Problem | Today | This project |
|---|---|---|
| **Preset&nbsp;characters** | When a person writes each king's character, betrayals happen as written | No strategy is written down. Kings with more wealth leave children, and names like "loyalist" are given afterward by counting what they did |
| **Reasons&nbsp;for&nbsp;betrayal** | When you are betrayed, it is hard to know why | Hides the fifteen things a king reads one at a time to find the reason. It also replays the years as if the king had held back |
| **Theory&nbsp;and&nbsp;practice** | The theory of the repeated prisoner's dilemma is usually only read about | Move sliders for memory, rumor, spoils and drought, and raise the kings for another 100 generations |

## 2. What it does

Six countries share a patchwork map. A pact is sewn in red thread, and a betrayal bursts the seam. The country with the most wealth (granary plus land) when the curtain falls wins.

<img src="docs/readme/screens_en.jpg" width="100%" alt="Three real screens of the deployed game (2026-12-31, UI in Korean). 1 Watch: a patchwork map of six kings with red pact stitches, each king's wealth of 14 and type on the right, and the chronicle of year 1. 2 Rule lab: a graph of what keeping gains over stabbing, and twelve worlds grown apart, keeping 0% to 90% of pacts. 3 Rule sliders: length, memory, rumor, spoils, drought, and stray armies">

<p align="center"><sub>The graph on the left of screen 2 was captured while still computing, so it differs slightly from the finished values, which are in the <a href="docs/measurements.md">measurements</a> (in Korean).</sub></p>

| User | What they can do |
|---|---|
| **Someone watching** | Follow pacts and betrayals year by year, and read the reason for each betrayal and what would have happened without it. Clicking a king opens a label with its thoughts |
| **Someone ruling** | Take one country, offer your hand and seal your orders. When the curtain falls, it shows year by year who was eyeing your back |
| **Someone experimenting** | Change six rules and "kings know the final year", raise the twelve worlds for another 100 generations, then watch those kings or play against them |

<details>
<summary><b>Playing as a king: how a year goes</b></summary>

**Envoys**: decide which neighbors to offer your hand to; if both sides offer, a pact holds for that year. **Sealed orders**: everyone decides at once whether to stay still or strike one country. An allied neighbor leaves its door open and is easy to stab. **Aid**: allies of the attacked country decide whether to come. **Harvest**: each pact kept adds 3 to the wealth of both sides. Betrayals are remembered and also spread as rumor. The AI kings' offers and orders are fixed before you choose, so they cannot see your choice in advance (checked by an automated test).

</details>

## 3. How I built it

The rules of a game, the kings' brains and evolution all live in one C file (`src/realm.c`). The same code runs as a native program for measuring and as WebAssembly in the browser.

```mermaid
flowchart LR
    R[Picked from candidates<br/>repository created] --> A[240 newborn kings<br/>144 random genes each]
    A --> B[14 games, six at a table<br/>pacts · orders · aid · harvest]
    B --> C[Wealthier kings<br/>leave children]
    C --> D[3% of genes<br/>change a little]
    D --> B
    C --> W[Twelve worlds<br/>after 600 generations]
    W --> F[Game<br/>watch · rule · rule lab]
    W --> T[Measurements and tests<br/>docs · tests]
    F --> P[Deploy<br/>GitHub Pages]
    classDef mine fill:#FFFFFF,stroke:#C8322B,stroke-width:3px,color:#C8322B
    classDef plain fill:#FFFFFF,stroke:#9AA0A8,stroke-width:1px,color:#2B3038
    class R,P mine
    class A,B,C,D,W,F,T plain
```

<p align="center"><sub>Thick red border = steps I did · gray = parts made with the AI coding tool (Claude)</sub></p>

For each neighbor, a king reads fifteen things such as grudges, goodwill, rumors, land size, number of allies and drought, and forms four urges: offer a hand, strike, help an attacked ally, oppose the attacker. The urges become probabilities, and the actual move is drawn from them. The learning method is **evolution**, not reinforcement learning. 240 kings live in twenty villages, and the wealthiest of three compared kings leaves a child. The makers helped in four ways: splitting the kings into villages, having 10% of children come from a richer village, seating strangers in some games, and picking values such as trade and spoils until both cooperation and betrayal appeared. Watch and rule modes are also adjusted to make a story, for example by redrawing games that would be too short. Details are in [how it works](docs/how-it-works.md) (in Korean).

### Work split with AI

| | Work |
|---|---|
| **AI&nbsp;coding&nbsp;tool** | Proposed game candidates, designed the rules, wrote the C and screen code, raised the kings for 600 generations, measured, wrote the automated tests, pictures and docs, and did this README cleanup. All 15 commits carry a Claude co-author line |
| **Me** | Picked this game from the candidates AI proposed, created the public repository, turned on GitHub Pages to deploy it |

<table>
<tr><th width="90" align="left">Situation</th><td>At first, whatever the rules, every world collapsed into either everyone fighting or everyone shutting the door.</td></tr>
<tr><th align="left">Action</th><td>The 240 kings were split into twenty villages of twelve, and children arriving from another village came from the richest of three compared villages. Then each help was removed in turn and the worlds were raised again for 400 generations to see which ones were needed.</td></tr>
<tr><th align="left">Result</th><td>With every help, <b>61%</b> of pacts were kept (8 of 12 worlds above half). Without imitating the richest village it was <b>26%</b> (2 of 12), and without villages 25% (4 of 12). Whether strangers help was not confirmed (55% without them, 8 of 12).</td></tr>
</table>

## 4. Results and limits

"Pacts kept" is the share of years in which two countries sharing a border made a pact and kept it to the end of that year.

| Item | Result |
|---|---|
| Changing&nbsp;the&nbsp;rules | Cutting memory from 95% to 0% lowers pacts kept from 72% to 50%, and tripling the spoils of betrayal lowers them to 51%. With drought at 5% it is 57%, at 60% it is 83% (24 runs of 120 generations per setting, standard error about 5 – 7 points) |
| An&nbsp;unbeatable&nbsp;king | None. When five types were seated in each other's lands, the king who lived like the locals usually did best. The loyalists' land earned 7.1 a year, about three times the 2.4 of the backstabbers' land (12,000 games per cell) |
| Where&nbsp;theory&nbsp;missed | Telling kings the final year did not break the pacts (73 · 70 · 71% in games of 5 · 10 · 20 years) |
| Strategies&nbsp;in&nbsp;the&nbsp;human&nbsp;seat | Stabbing one neighbor every year ranks 3.49 on average, better than 4.05 for always keeping, but yearly wealth drops from 6.15 to 4.28 (2,000 games per strategy, re-run on 2026-12-31 with the same values) |
| Automated&nbsp;tests | **8 rule and brain tests pass** (`node --test tests/realm.test.cjs`, Node 22, 2026-12-31). The 7 page tests need jsdom installed and were not run in this cleanup |

> [!WARNING]
> **Limits** — Values such as trade 3 and spoils 5 were chosen by the makers, and not every other value was tested for the same conclusions. King types are names given by fixed thresholds, so other thresholds would change the shares. The 24 runs per rule start twice from the same worlds, so differences of around 10 points may be chance. There is no record of games played by people, and sound and behavior on real phones have not been checked.

## 5. Review

The README records both what theory got right (weak memory or large spoils mean fewer pacts) and what it missed (more drought means more pacts, and knowing the end does not break them). It also keeps the measurements that show pacts did not grow entirely on their own, taken by removing each help. **If I did it again**, I would first measure whether the conclusions hold when values such as trade and spoils change, and how games played by people turn out.

## Code and running it

| Location | Contents |
|---|---|
| [`src/realm.c`](src/realm.c) | Rules of a game, the kings' brains, evolution. `src/realm.wasm.js` is the WebAssembly built from it |
| [`src/`](src) | Screen: patchwork map (`quilt.js`), chronicle text (`tale.js`), rule lab (`lab.js`), flow (`app.js`), sound (`sound.js`) |
| [`data/`](data) | Twelve worlds after 600 generations (`worlds.js`), 40 kings of each type (`hall.js`), values measured in advance (`sweeps.js`) |
| [`tools/`](tools) · [`tests/`](tests) | Tools for raising kings, measuring and building the WebAssembly · 8 rule and brain tests, 7 page tests |

```bash
git clone https://github.com/MoriochoRadio/ai-betrayal-kingdom.git && cd ai-betrayal-kingdom
node --test tests/realm.test.cjs   # 8 tests that need no install
npm install && npm test            # page tests too (installs jsdom)
npm start                          # http://localhost:8080
npm run build                      # only after editing src/realm.c (needs clang and lld)
```

To play, a browser is all you need. There is nothing to install, no login and no key.

## More

| Document | Contents |
|---|---|
| [How&nbsp;it&nbsp;works](docs/how-it-works.md) | Rules and values of a game, the kings' brains, learning, what the makers helped with, commands to rebuild (in Korean) |
| [Measurements](docs/measurements.md) | Full tables for every rule, matchups between types, what was not measured (in Korean) |
| [Previous&nbsp;README](docs/프로젝트_기록.md) | The entire README before the 2026-12-31 cleanup (in Korean) |

<sub>No external data · fonts Bagel Fat One and Gothic A1 are loaded from Google Fonts (SIL OFL 1.1) · code [MIT License](LICENSE) · third-party items [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md)</sub>
