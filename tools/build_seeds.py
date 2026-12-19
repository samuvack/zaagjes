"""Bouwt app/models/seeds.json: gekwantiseerde startvoorbeelden + voorgetrainde lineaire kop."""
import json, base64, numpy as np, os
rows = json.load(open('data/embeddings.json'))
src = ['eigen'] * len(rows)
if os.path.exists('data/embeddings_commons.json'):
    c = json.load(open('data/embeddings_commons.json')); rows += c; src += ['commons'] * len(c)
keep = [i for i, r in enumerate(rows) if r['lab'] != 'twijfel']
X = np.array([rows[i]['v'] for i in keep], np.float32)
y = np.array([1.0 if rows[i]['lab'] == 'zaagje' else 0.0 for i in keep])
sw = np.array([1.0 if src[i] == 'eigen' else 0.7 for i in keep])
def train(X, y, sw, l2=1e-3, it=250, lr=0.5):  # identiek aan classifier.js
    wp, wn = sw[y == 1].sum(), sw[y == 0].sum()
    cw = sw * np.where(y == 1, 1.0, wp / wn); W = cw.sum()
    w = np.zeros(X.shape[1], np.float64); b = 0.0
    for _ in range(it):
        p = 1 / (1 + np.exp(-(X @ w + b))); e = (p - y) * cw
        w -= lr * (X.T @ e / W + l2 * w); b -= lr * e.sum() / W
    return w, b
w, b = train(X, y, sw)
scales = np.abs(X).max(1) / 127.0
q = np.round(X / scales[:, None]).clip(-127, 127).astype(np.int8)
out = {'dim': int(X.shape[1]), 'y': y.astype(int).tolist(), 'sw': sw.tolist(),
       'scales': [float(f'{s:.6g}') for s in scales], 'vecs': base64.b64encode(q.tobytes()).decode(),
       'w': [float(f'{v:.6g}') for v in w], 'b': float(b)}
json.dump(out, open('app/models/seeds.json', 'w'), separators=(',', ':'))
print('seeds:', len(y), 'pos', int(y.sum()), 'neg', int((1 - y).sum()), 'bytes', os.path.getsize('app/models/seeds.json'))
