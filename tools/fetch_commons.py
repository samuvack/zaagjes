"""Haalt foto's van andere strandschelpen (negatieven) en zaagjes (controle) van Wikimedia Commons."""
import json, os, sys, time, urllib.parse, urllib.request
UA = {'User-Agent': 'zaagjes-shell-classifier/0.1 (research script)'}
SOORTEN = {
  'ander': ['Cerastoderma edule shell', 'Macoma balthica shell', 'Spisula subtruncata', 'Spisula solida shell',
            'Ensis leei shell', 'Mytilus edulis shell beach', 'Crepidula fornicata shell', 'Mya arenaria shell',
            'Petricola pholadiformis', 'Abra alba shell', 'Angulus tenuis', 'Barnea candida', 'Lutraria lutraria shell',
            'Magallana gigas shell beach', 'Mactra stultorum', 'Chamelea gallina', 'Fabulina fabula'],
  'zaagje': ['Donax vittatus'],
}
def api(params):
    q = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(params | {'format': 'json'})
    return json.load(urllib.request.urlopen(urllib.request.Request(q, headers=UA), timeout=30))
meta = []
for lab, terms in SOORTEN.items():
    for t in terms:
        r = api({'action': 'query', 'generator': 'search', 'gsrsearch': t + ' filetype:bitmap', 'gsrnamespace': 6,
                 'gsrlimit': 12, 'prop': 'imageinfo', 'iiprop': 'url|mime', 'iiurlwidth': 400})
        for p in (r.get('query', {}).get('pages', {}) or {}).values():
            ii = p.get('imageinfo', [{}])[0]
            if ii.get('mime') not in ('image/jpeg', 'image/png'): continue
            fn = f"{lab}_{len(meta):03d}.jpg"
            try:
                data = urllib.request.urlopen(urllib.request.Request(ii['thumburl'], headers=UA), timeout=30).read()
            except Exception as e:
                print('skip', e); continue
            open('data/commons/' + fn, 'wb').write(data)
            meta.append({'file': fn, 'lab': lab, 'term': t, 'title': p['title']})
            time.sleep(0.2)
        print(t, len(meta), flush=True)
json.dump(meta, open('data/commons/meta.json', 'w'), indent=1)
