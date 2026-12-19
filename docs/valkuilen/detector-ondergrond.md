# Andere ondergrond, schelpen dicht bij de camera

Op 19-12-2026 testte Samuel de app op een houten tafel van dichtbij: van de 3 zaagjes werd er maar 1 half gevonden. Drie oorzaken: (1) het achtergrondvenster (lange zijde/14) was klein naast een grote schelp, waardoor de schelp zelf het gemiddelde optrok; (2) enkel helderheid telde, waardoor een oranje schelp op bruin hout niet afstak; (3) vaste drempels die afgesteld waren op korrelig zand.
Oplossing (v5): een venster van lange zijde/7, een score van helderheid plus 0,5 × kleurverschil, drempels die meeschalen met de ruis van de ondergrond (begrensd door de oude zandwaarden) en maxAreaFrac 0,12. Bij een wijziging de testfoto's in `data/extra/` meenemen: `tools/test_detector.html?extra=tafel1.jpg`.
