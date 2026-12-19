# Beslissingen

## Geldig
1. (19-12-2026) Twee stappen: klassieke kandidaatdetectie (helderheid t.o.v. lokaal zand) en daarna een classificatie per uitsnede (MobileNet v2-kenmerken met logistische regressie). Geen eigen objectdetector, want er zijn te weinig gelabelde data.
2. (19-12-2026) De app leert op het toestel bij: tikken met ✓/✗ voegt een voorbeeld toe (gewicht 3) en hertraint de kop vanaf de startkop. Opslag in localStorage; export en import als JSON.
3. (19-12-2026) Hosting: publieke GitHub-repo `samuvack/zaagjes`, enkel `app/` op GitHub Pages (Samuel koos dit). Foto's blijven lokaal.
4. (19-12-2026) Negatieven van andere soorten komen voorlopig van Wikimedia Commons (28 foto's, gewicht 0,7). Strandfoto's van andere schelpen zijn beter en worden verzameld via de export in de app.
5. (19-12-2026) Standaarddrempel 60%: op Samuels foto's 77 van de 80 zaagjes gevonden en 0 keer zand fout gerekend (leave-one-photo-out).

## Vervangen

## Te bevestigen
- Zijn de kleine geribde schelpjes (bv. uitsnede 02_05, 06_03) en de verweerde, gespikkelde schelpen geen zaagjes? Nu staan ze als "twijfel" buiten de training.
