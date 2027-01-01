# Renshuu (練習)

A phone app that turns my own GitHub code into practice exercises.

- **Fill the gaps**, **reorder the lines**, then **rebuild it from memory**
- Animated lessons on ideas I haven't used yet, plus short ones that unlock when I do
- Uses only the repos I choose: the `use` list in `grown.json`
- Reads Python, JavaScript, TypeScript, PHP, C#, GitHub Actions, Dockerfiles and Kubernetes files
- **Grows by itself**: a daily task writes new lessons from my newest code (see `GROWING.md`)
- Spaced repetition: right answers come back later, wrong ones tomorrow
- Works offline once opened

Plain JavaScript, with no build step or dependencies. Progress is saved on the device.

| File | What it does |
|---|---|
| `engine.js` | Finds functions in code, makes exercises, schedules cards |
| `github.js` | Reads public repos from the GitHub API |
| `concepts.js` | Short lessons that unlock from my code |
| `course.js` | The Learn tab |
| `rig.js` | The characters, and how their arms, legs and faces move |
| `art.js`, `films.js`, `stage.js` | The props and scenery, the stories, and the player |
| `grown.json`, `grown.js` | Lessons written from my repos, and the checks they must pass |
| `path.js`, `games.js`, `tracer.js` | The platforms, the games, and stepping through code |
| `app.js` | The screens |
| `sw.js` | Keeps the app working offline |

## Adding a lesson

Add it to `course.js`, following the shape described at the top of that file. The tests check that it's complete, and run its Python to make sure the answer is right.

If you change any Python in a lesson, run `python tools/make_traces.py` so the app can replay it.

Run the tests with `node --test`. Every push to `main` runs them, then deploys to GitHub Pages if they pass.
