# Beslissingen

## Geldig
1. (19-12-2026) Twee stappen: klassieke kandidaatdetectie (helderheid t.o.v. lokaal zand) en daarna een classificatie per uitsnede (MobileNet v2-kenmerken met logistische regressie). Geen eigen objectdetector, want er zijn te weinig gelabelde data.
2. (19-12-2026) De app leert op het toestel bij: tikken met ✓/✗ voegt een voorbeeld toe (gewicht 3) en hertraint de kop vanaf de startkop. Opslag in localStorage; export en import als JSON.
3. (19-12-2026) Hosting: publieke GitHub-repo `samuvack/zaagjes`, enkel `app/` op GitHub Pages (Samuel koos dit). Foto's blijven lokaal.
4. (19-12-2026) Negatieven van andere soorten komen voorlopig van Wikimedia Commons (28 foto's, gewicht 0,7). Strandfoto's van andere schelpen zijn beter en worden verzameld via de export in de app.
6. (19-12-2026) Elke schelp op Samuels 16 foto's is een zaagje, ook de kleine geribde (buitenkant) en de verweerde, gespikkelde schelpen (Samuel bevestigde dit). Alle twijfel- en 'ander'-uitsnedes zijn nu zaagje: 97 zaagjes en 42 keer zand.
7. (19-12-2026) Standaarddrempel 60%: 92 van de 97 zaagjes gevonden, 0 keer zand fout gerekend (leave-one-photo-out); 2 van de 28 Commons-soorten worden nog als zaagje gezien.

## Vervangen
5. (19-12-2026) Standaarddrempel 60% met 77/80 zaagjes; vervangen door 7 na het omlabelen (6).

## Te bevestigen
