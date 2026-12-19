# App blokkeert op iPhone

Op 19-12-2026 kon Samuel op zijn iPhone niets meer aanpassen. Er waren twee oorzaken:
1. De analyse liep in elke `requestAnimationFrame` met `dataSync()`, wat de hoofdthread bezet hield. Met een 6× vertraagde CPU reageerde een tik na ±800 ms.
2. Per beeld werden tot 12 nieuwe canvassen gemaakt. iOS Safari ruimt die traag op en heeft een geheugenlimiet voor canvassen.

Oplossing: een aparte analyselus met `await tensor.data()` (hoogstens ±9 analyses per seconde), een vaste pool van canvassen, de analyse stilgezet terwijl het menu open is, en fouten zichtbaar in de statusregel. Daarna reageerde een tik binnen 40 à 100 ms. Meten met `tools/latency.mjs <url>`.
