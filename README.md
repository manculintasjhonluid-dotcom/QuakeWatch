# QuakeWatch
Educational earthquake dashboard using USGS GeoJSON feeds, Leaflet, OpenStreetMap and Chart.js. No API key or build step. Internet connection required.

## Run
1. Download the ZIP and extract it.
2. In VS Code choose File > Open Folder > QuakeWatch.
3. Install the Live Server extension, right-click index.html, choose Open with Live Server. (Use a server: map tiles may be blocked when opening the file directly.)

## Deploy to GitHub Pages
1. Create an empty public repository named QuakeWatch on github.com.
2. In the project folder:
```bash
git init
git add .
git commit -m "Initial project structure"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/QuakeWatch.git
git push -u origin main
```
3. Repository Settings > Pages > Deploy from a branch > main, / (root) > Save.
4. After a few minutes open https://YOUR-USERNAME.github.io/QuakeWatch/

## Commit messages per file
To commit file by file, replace `git add .` and the single commit above with `git add <file>` and `git commit -m "<message>"` for each:

| File | Message |
|---|---|
| index.html | Add dashboard HTML layout |
| css/style.css | Implement responsive dashboard styling |
| js/api.js | Integrate USGS earthquake API |
| js/map.js | Add interactive Leaflet earthquake map |
| js/charts.js | Implement earthquake analytics charts |
| js/app.js | Add dashboard logic, filtering and auto refresh |
| assets/images/favicon.svg | Add site icon |
| README.md | Add application documentation |
| LICENSE | Add MIT license |

## Manual test checklist
- Cards match the feed; search, filters, sorting and Load more work.
- Marker popups, details panel, Reset view and Philippines tab work.
- Offline, Refresh now shows an error and the outdated label.
- Check a narrow screen and the browser console.

Not an official alert system. For Philippine bulletins see PHIVOLCS.
