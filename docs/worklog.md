# Worklog

## 19-12-2026: detectie op andere ondergrond (v5)
- Wat: de detector gebruikt nu ook kleur, een ruimer achtergrondvenster en drempels die zich aanpassen; 2 tafelschelpen als voorbeeld; versie zichtbaar in de statusregel; de SW haalt bestanden zonder HTTP-cache.
- Waarom: op Samuels tafeltest werd van 3 zaagjes er maar 1 half gevonden (en zijn gsm draaide nog de oude versie).
- Stand: op de tafelfoto 2 van 3 volledig gevonden (de derde staat onder een kader in de screenshot); zand onveranderd goed.
- Open: bevestiging op de gsm.

## 19-12-2026: app blokkeerde op iPhone
- Wat: aparte, asynchrone analyselus, een pool van canvassen, de analyse pauzeert als het menu open is, fouten in de statusregel; cache v4.
- Waarom: Samuels iPhone reageerde niet meer op knoppen.
- Stand: een tik reageert binnen 40 à 100 ms (was ±800 ms) bij een 6× vertraagde CPU; op de iPhone zelf nog niet bevestigd.
- Open: Samuel test opnieuw.

## 19-12-2026: twijfelgevallen zijn zaagjes
- Wat: 17 uitsnedes omgelabeld naar zaagje, seeds opnieuw gebouwd, cache v3.
- Waarom: Samuel bevestigde dat alle schelpen op de foto's zaagjes zijn.
- Stand: 92/97 zaagjes bij 60%, 0 keer zand fout; 2/28 andere soorten nog als zaagje.
- Open: negatieven op het strand verzamelen.

## 19-12-2026: eerste versie Zaagjeszoeker
- Wat: webapp (camera, detectie, MobileNet-kenmerken, lineaire kop, tikken om bij te leren, offline) + tools + seeds uit 16 strandfoto's en 28 Commons-foto's.
- Waarom: Samuel wil al filmend zaagjes vinden tussen andere schelpen.
- Stand: getest in desktop-Chrome met een nepcamera; op GitHub Pages gezet.
- Open: testen op de gsm, negatieven van andere schelpen op het strand verzamelen.
