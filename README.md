# Soul Couples

A minimal, soulful couple's photo and video gallery — **no database**, loaded directly from your local folder (`Littappi/Luttappi/`).

- **Password:** `luttappi` (edit `PASSWORD` at the top of `app.js` to change it)
- **Separated & Ordered:** **Photos (346)** and **Videos (58)** in separate tabs, sorted chronologically by month/year (with a **Newest / Oldest** toggle).

## Updating the Media List
If you add or remove photos or videos inside `Littappi/Luttappi/`, regenerate `gallery-data.js` with:
```powershell
node build-gallery.mjs
```

## Opening
Open `index.html` directly in a browser, or run a local server:
```powershell
python -m http.server 8080
```
then visit `http://localhost:8080`.

> Note: A simple client-side password match only hides the page casually. Also note `VID_20261125_133818008.mp4` is `108.8 MB`, which exceeds GitHub's standard 100 MB per-file push limit (use Git LFS or compress it if pushing to GitHub).
