# Stepwell of time

A 3D timeline of science, world history, Indian history, Indian mythology and world faiths on one spiral path, shaped as a Rajasthani stepwell. The Big Bang is at the water, and December 2026 is at ground level. Arcs show what led to what and which stories different peoples share.

## Run it

```
python3 -m http.server 8000
```

Then open http://localhost:8000. There is no build step. Three.js r128 and the fonts load from a CDN, so you need to be online.

## Files

- `data.js`: every event, one per row, sorted by year. Add or edit events here.
- `links.js`: cause and effect links, shared stories and chains.
- `check.js`: run `node check.js` after editing events or links. It finds wrong names, bad order and missing models.
- `models.js`: the small 3D models, built from simple shapes.
- `main.js`: the spiral, camera, labels and interface.
- `index.html`: the page and its styles.

Sacred stories stand at their traditional dates, or where they were first written down, and are labelled as tradition.
