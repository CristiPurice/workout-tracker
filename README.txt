Workout Tracker – PWA
======================

Compatibilitate iOS 18.x (Safari + Add to Home Screen).

Cum folosești pe iPhone:
1) Publică folderul pe un host HTTPS (ex.: GitHub Pages / Netlify / Vercel).
2) Deschide URL-ul în Safari.
3) Share → Add to Home Screen. App-ul rulează standalone, offline-capable.
4) Datele se salvează local (localStorage). Export/Import JSON pentru backup.

Fișiere:
- index.html – UI principal (vanilla JS, fără framework)
- styles.css – stilizare
- app.js – logică (progres zilnic/săptămânal, reset, import/export, dark mode)
- manifest.webmanifest – metadate PWA
- sw.js – service worker (cache offline)
- icons/ – iconuri pentru Home Screen

Test rapid local (desktop):
- Într-un terminal: `python3 -m http.server 5173` în folderul proiectului.
- Deschide http://localhost:5173 în Safari (sau alt browser). Service Worker necesită origin (http/https).

Generat: 2025-09-05T09:53:54.952471
