# Stepwell of time

A 3D timeline of world history, Indian history and Indian mythology on one spiral path, shaped as a Rajasthani stepwell. The first human ancestors stand at the water, and December 2026 is at ground level.

## Run it

```
python3 -m http.server 8000
```

Then open http://localhost:8000. There is no build step. Three.js r128 and the fonts load from a CDN, so you need to be online.

## Files

- `data.js`: every event, one per row, sorted by year. Add or edit events here.
- `models.js`: the small 3D models, built from simple shapes.
- `main.js`: the spiral, camera, labels and interface.
- `index.html`: the page and its styles.

Mythology is placed by the Puranic order of ages and labelled as tradition, not as dated archaeology.
