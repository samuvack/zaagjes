# Zaagjeszoeker

Webapp voor de gsm die live met de camera **zaagjes** (*Donax vittatus*, schelpjes met gekartelde rand) herkent tussen ander strandmateriaal. Voor het ruilen van schelpjes tegen papieren bloemen aan zee.

## Waar wat staat
- `app/`: de webapp (statisch, wordt via GitHub Actions op GitHub Pages gezet). `detector.js` zoekt kandidaten (heldere vlekken op zand), `embedder.js` geeft MobileNet v2-kenmerken, `classifier.js` is de lineaire kop met de eigen voorbeelden, `app.js` is de UI en de lus, `sw.js` is de offline cache.
- `app/models/seeds.json`: startvoorbeelden (int8) en de voorgetrainde kop. Gebouwd met `tools/build_seeds.py`.
- `tools/`: test- en bouwscripts (Playwright met systeem-Chrome, een python-venv in `.venv`).
- `data/` (niet in git): Samuels foto's, uitsnedes, labels (`labels.json`), embeddings, Commons-foto's.

## Vaste regels
- Alles draait in de browser van de gsm. Geen server, geen API-sleutel.
- Na een wijziging aan `app/`: de versie van `CACHE` in `sw.js` verhogen, anders blijft de gsm de oude versie tonen.
- `data/` komt nooit in de publieke repo.
- Het geheugen in lagen staat in `docs/` (zie `~/.claude/CLAUDE.md`).
