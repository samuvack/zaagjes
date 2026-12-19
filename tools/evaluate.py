"""Leave-one-photo-out evaluatie van de lineaire kop (zelfde logistieke regressie als in de app)."""
import json, numpy as np
rows = json.load(open('data/embeddings.json'))
X = np.array([r['v'] for r in rows], np.float32)
lab = np.array([r['lab'] for r in rows]); img = np.array([r['name'][:2] for r in rows]); aug = np.array([r['aug'] for r in rows])
def train(X, y, w8, l2=1e-3, it=300, lr=0.5):
    w = np.zeros(X.shape[1]); b = 0.0
    for _ in range(it):
        p = 1/(1+np.exp(-(X@w+b))); g = (p-y)*w8
        w -= lr*(X.T@g/w8.sum() + l2*w); b -= lr*g.sum()/w8.sum()
    return w, b
known = lab != 'twijfel'
y = (lab == 'zaagje').astype(float)
errs = 0; tot = 0; probs = {}
for im in sorted(set(img)):
    tr = known & (img != im); te = known & (img == im) & (aug == 0)
    w8 = np.where(y[tr] == 1, 1.0, (y[tr] == 1).sum() / (y[tr] == 0).sum())
    w, b = train(X[tr], y[tr], w8)
    p = 1/(1+np.exp(-(X[te]@w+b)))
    for n, pp, yy in zip(np.array([r['name'] for r in rows])[te], p, y[te]):
        probs[n] = (pp, yy); tot += 1; errs += (pp > 0.5) != yy
print(f'LOPO nauwkeurigheid: {1-errs/tot:.3f} ({tot-errs}/{tot})')
for n, (pp, yy) in sorted(probs.items()):
    if (pp > 0.5) != yy: print('  fout:', n, round(float(pp), 2), 'echt', int(yy))
w8 = np.where(y[known] == 1, 1.0, (y[known] == 1).sum() / (y[known] == 0).sum())
w, b = train(X[known], y[known], w8)
for n, l, v, a in zip([r['name'] for r in rows], lab, X, aug):
    if l == 'twijfel' and a == 0: print('  twijfel', n, round(float(1/(1+np.exp(-(v@w+b)))), 2))
