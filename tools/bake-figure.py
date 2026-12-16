"""Bakes the 3D figure (model/woman.bin + textures) from MakeHuman's CC0 assets.

  python tools/bake-figure.py <assets dir> model

<assets dir> holds base/ (base.obj, default.mhskel, default_weights.mhw and t/*.target from the makehuman repository)
plus clothes/, hair/, skins/, eyes/, eyebrows/ and eyelashes/ from makehuman_system_assets_cc0.zip.
Output axes: x forward, y up, z to her right, in metres. Needs numpy and Pillow.
"""
import json, struct, sys
import numpy as np
from PIL import Image, ImageFilter
SRC, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'

def obj(path, groups=None):
    v, vt, faces, g = [], [], [], ''
    for l in open(path, encoding='utf-8'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': vt.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f' and (groups is None or g in groups):
            f = [(int(a.split('/')[0]) - 1, int(a.split('/')[1]) - 1) for a in p[1:]]
            faces += [(f[0], f[i], f[i + 1]) for i in range(1, len(f) - 1)]
    return np.array(v), np.array(vt), faces

def target(name):
    d = np.zeros((N, 3))
    for l in open(f'{SRC}base/t/{name}.target', encoding='utf-8'):
        if l[0] != '#' and l.strip(): i, x, y, z = l.split(); d[int(i)] = [float(x), float(y), float(z)]
    return d

base, base_uv, body_f = obj(SRC + 'base/base.obj', {'body'}); N = len(base)
u = 'universal-female-young-'
V = base + target('caucasian-female-young') + .55 * target(u + 'averagemuscle-averageweight') + .25 * target(u + 'maxmuscle-averageweight') \
    + .2 * target(u + 'averagemuscle-minweight') + .6 * target('female-young-averagemuscle-averageweight-idealproportions') \
    + .5 * target('female-young-averagemuscle-averageweight-mincup-averagefirmness') + .35 * target('mouth-corner-puller')
BLINK = target('eye-left-closure') + target('eye-right-closure')

def mhclo(path, pts):
    """Fits a clothes-type asset to the body. Returns positions, the base triples behind each vertex, and hidden body vertices."""
    sc, rows, hide, mode = [1, 1, 1], [], set(), ''
    for l in open(path, encoding='utf-8'):
        p = l.split()
        if not p or l[0] == '#': continue
        if p[0] in ('x_scale', 'y_scale', 'z_scale'):
            k = 'xyz'.index(p[0][0]); sc[k] = abs(pts[int(p[1]), k] - pts[int(p[2]), k]) / float(p[3])
        elif p[0] == 'verts': mode = 'v'
        elif p[0] == 'delete_verts': mode = 'd'
        elif mode == 'v' and (p[0].lstrip('-').isdigit()):
            rows.append(([int(p[0])] * 3, [1, 0, 0], [0, 0, 0]) if len(p) == 1 else ([int(x) for x in p[:3]], [float(x) for x in p[3:6]], [float(x) for x in p[6:9]]))
        elif mode == 'd':
            q = l.replace(' - ', '-').split()
            for r in q:
                a, _, b = r.partition('-'); hide |= set(range(int(a), int(b or a) + 1))
    tri = np.array([r[0] for r in rows]); w = np.array([r[1] for r in rows], float); off = np.array([r[2] for r in rows], float) * sc
    return (pts[tri] * w[..., None]).sum(1) + off, tri, w, hide

# ---- bones: MakeHuman's 163 reduced to the ones the poses need
BONES = ['pelvis', 'sp5', 'sp4', 'sp3', 'sp2', 'sp1', 'n1', 'n2', 'head'] + [b + s for s in '12' for b in ['cl', 'shd', 'ua', 'uu', 'fa', 'ff', 'hand', 'th', 'tt', 'sh', 'ss', 'foot', 'toe']] + ['tail1', 'tail2', 'tail3']
SK = json.load(open(SRC + 'base/default.mhskel')); parent = {k: v['parent'] for k, v in SK['bones'].items()}
MAP = {'root': 'pelvis', 'pelvis': 'pelvis', 'spine05': 'sp5', 'spine04': 'sp4', 'spine03': 'sp3', 'spine02': 'sp2', 'spine01': 'sp1', 'neck01': 'n1', 'neck02': 'n1', 'neck03': 'n2', 'head': 'head'}
SIDED = {'clavicle': 'cl', 'shoulder01': 'shd', 'upperarm01': 'ua', 'upperarm02': 'uu', 'lowerarm01': 'fa', 'lowerarm02': 'ff', 'wrist': 'hand', 'upperleg01': 'th', 'upperleg02': 'tt', 'lowerleg01': 'sh', 'lowerleg02': 'ss', 'foot': 'foot'}
def to_bone(b):
    while b:
        n, _, s = b.partition('.')
        if b in MAP or n in MAP: return MAP.get(b, MAP.get(n))
        if n in SIDED: return SIDED[n] + ('1' if s == 'R' else '2')
        if n.startswith('toe'): return 'toe' + ('1' if s == 'R' else '2')
        b = parent[b]
W = np.zeros((N, len(BONES)))
for b, lst in json.load(open(SRC + 'base/default_weights.mhw'))['weights'].items():
    k = BONES.index(to_bone(b))
    for i, x in lst: W[i, k] += x
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
joint = lambda b, e='head': V[SK['joints'][SK['bones'][b][e]]].mean(0)
axes = lambda p: np.stack([p[..., 2], p[..., 1], -p[..., 0]], -1) * .1
J = {}
for mh, b in MAP.items():
    if b not in J and mh not in ('root', 'pelvis'): J[b] = joint(mh)
for mh, b in SIDED.items():
    for s, k in (('R', '1'), ('L', '2')): J[b + k] = joint(f'{mh}.{s}')
for s, k in (('R', '1'), ('L', '2')):
    J['toe' + k] = joint(f'toe2-1.{s}'); J['toeEnd' + k] = joint(f'toe2-3.{s}', 'tail'); J['thumbSide' + k] = joint(f'finger2-1.{s}'); J['pinkySide' + k] = joint(f'finger5-1.{s}'); J['palm' + k] = joint(f'finger3-1.{s}'); J['tip' + k] = joint(f'finger3-3.{s}', 'tail')
J['pelvis'] = (J['th1'] + J['th2']) / 2; J['headTop'] = joint('head', 'tail')

parts, blob = {}, bytearray()
def put(a):
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(a.tobytes()); return o
def part(name, pos, uv, faces, weights, blink=None):
    """Splits vertices on UV seams but keeps the smooth normals, then packs everything small."""
    P = axes(pos); tri = np.array([[a[0] for a in f] for f in faces]); n = np.zeros_like(P)
    fn = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]])
    for k in range(3): np.add.at(n, tri[:, k], fn)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    ids, src, idx = {}, [], []
    for f in faces:
        for c in f:
            if c not in ids: ids[c] = len(src); src.append(c)
            idx.append(ids[c])
    vi = np.array([c[0] for c in src]); ti = np.array([c[1] for c in src])
    top = np.argsort(-weights[vi], 1)[:, :4]; w = np.take_along_axis(weights[vi], top, 1); w /= w.sum(1, keepdims=True)
    wq = np.round(w * 255).astype(int); wq[:, 0] += 255 - wq.sum(1)
    lo, hi = P[vi].min(0), P[vi].max(0); span = (hi - lo).max()
    d = dict(n=len(vi), i=len(idx), lo=lo.round(5).tolist(), span=round(float(span), 6),
             pos=put(np.c_[np.round((P[vi] - lo) / span * 65535), np.zeros(len(vi))].astype('<u2')), nrm=put(np.c_[np.round(n[vi] * 127), np.zeros(len(vi))].astype('i1')),
             uv=put(np.round(np.clip(uv[ti], 0, 1) * 65535).astype('<u2')), si=put(top.astype('u1')), sw=put(wq.astype('u1')), idx=put(np.array(idx, '<u2')))
    if blink is not None:
        b = axes(blink)[vi]; k = np.where(np.abs(b).max(1) > 1e-5)[0]
        d['blink'] = dict(n=len(k), ids=put(k.astype('<u2')), d=put(np.round(b[k] * 1e6).astype('<i2')))
    parts[name] = d; assert len(vi) < 65536

def fitted(path, name, weights=None, blink=False):
    folder = path.rsplit('/', 1)[0]; pos, tri, w, hide = mhclo(SRC + path + '.mhclo', V)
    _, uv, f = obj(SRC + path + '.obj')
    sw = np.einsum('ij,ijk->ik', np.clip(w, 0, None), W[tri]) if weights is None else weights(pos)
    sw /= np.maximum(sw.sum(1, keepdims=True), 1e-9)
    bl = None
    if blink: bl = mhclo(SRC + path + '.mhclo', V + BLINK)[0] - pos
    part(name, pos, uv, f, sw, bl); return hide, pos

hide, _ = fitted('clothes/female_sportsuit01/female_sportsuit01', 'cloth')
# The top is cut sleeveless in the shader (ARMHOLE in js/figure3d.js), so the skin under the sleeves stays,
# and so do two rings of skin just inside every hem, so nothing gapes when she bends.
A = axes(V); covered = set(hide); hide = {i for i in hide if .26 * A[i, 1] + .966 * abs(A[i, 2]) < .225 or A[i, 1] < .2}
for _ in range(2):
    edge = set()
    for f in body_f:
        ids = {c[0] for c in f}
        if not ids <= hide: edge |= ids & hide
    hide -= edge
# skin that stays under the cloth is pulled in a little, fading out towards the armhole
tri = np.array([[c[0] for c in f] for f in body_f]); nb = np.zeros_like(V); fn = np.cross(V[tri[:, 1]] - V[tri[:, 0]], V[tri[:, 2]] - V[tri[:, 0]])
for k in range(3): np.add.at(nb, tri[:, k], fn)
nb /= np.maximum(np.linalg.norm(nb, axis=1, keepdims=True), 1e-9)
tuck = np.zeros(N); tuck[list(covered)] = 1
arm = np.where(A[:, 1] > .2, np.clip((.263 - .26 * A[:, 1] - .966 * np.abs(A[:, 2])) / .02, 0, 1), 1)
part('body', V - nb * (tuck * arm * .13)[:, None], base_uv, [f for f in body_f if not any(c[0] in hide for c in f)], W, BLINK)
H = BONES.index('head'); head_only = lambda pos: np.eye(len(BONES))[np.full(len(pos), H)]
fitted('eyes/low-poly/low-poly', 'eyes', head_only)
fitted('eyebrows/eyebrow001/eyebrow001', 'brows', head_only); fitted('eyelashes/eyelashes01/eyelashes01', 'lashes', head_only, True)

hp = mhclo(SRC + 'hair/ponytail01/ponytail01.mhclo', V)[0]
back = hp[hp[:, 2] < hp[:, 2].min() + .55]; root = np.array([0, back[:, 1].max() - .25, back[:, 2].mean()]); low = hp[:, 1].min()
print('tail root', root, 'low', low)
for k in range(3): J[f'tail{k + 1}'] = root + np.array([0, (low - root[1]) * k / 3, 0])
J['tailEnd'] = np.array([0, low, root[2]])
def hair_w(pos):
    w = np.zeros((len(pos), len(BONES))); T = BONES.index('tail1')
    behind = np.clip((root[2] + .35 - pos[:, 2]) / .25, 0, 1); f = np.clip((root[1] - pos[:, 1]) / (root[1] - low), 0, 1) * 3
    for k in range(3):
        a = np.clip(1 - np.abs(f - .5 - k), 0, 1); 
        if k == 2: a = np.where(f > 2.5, 1, a)
        if k == 0: a = np.where(f < .5, np.clip(f * 2, 0, 1), a)
        w[:, T + k] = a * behind
    w[:, H] = np.clip(1 - w.sum(1), 0, 1); return w
fitted('hair/ponytail01/ponytail01', 'hair', hair_w)

head = json.dumps(dict(bones=BONES, joints={k: axes(v).round(5).tolist() for k, v in J.items()}, parts=parts), separators=(',', ':')).encode()
head += b' ' * (-len(head) % 4)
open(OUT + 'woman.bin', 'wb').write(struct.pack('<I', len(head)) + head + blob)

# ---- textures
def save(im, name, q): im.save(OUT + name, quality=q, method=6)
skin = Image.open(SRC + 'skins/young_caucasian_female2/young_lightskinned_female_diffuse2.png').convert('RGB')
# only the parts that show are kept; the rest (under the clothes) is painted flat
m = Image.new('L', (2048, 2048), 0); from PIL import ImageDraw; dr = ImageDraw.Draw(m)
for f in body_f:
    if not any(c[0] in hide for c in f): dr.polygon([(base_uv[c[1]][0] * 2048, (1 - base_uv[c[1]][1]) * 2048) for c in f], fill=255)
m = m.filter(ImageFilter.MaxFilter(9)); flat = Image.new('RGB', skin.size, (214, 170, 140)); flat.paste(skin, mask=m)
save(flat.resize((1536, 1536), Image.LANCZOS), 'skin.webp', 80)
hair = Image.open(SRC + 'hair/ponytail01/ponytail01_diffuse.png').convert('RGBA'); a = hair.getchannel('A'); g = hair.convert('L'); 
mean = np.asarray(g)[np.asarray(a) > 128].mean(); g = g.point(lambda x: min(255, int(x * 150 / mean)))
save(Image.merge('RGBA', (g, g, g, a)).resize((1024, 1024), Image.LANCZOS), 'hair.webp', 78)
for p, n, s in (('eyebrows/eyebrow001/eyebrow001', 'brows', 256), ('eyelashes/eyelashes01/eyelashes01', 'lashes', 256)): 
    save(Image.open(f'{SRC}{p}.png').convert('RGBA').resize((s, s), Image.LANCZOS), n + '.webp', 85)
save(Image.open(SRC + 'eyes/materials/brown_eye.png').convert('RGB').resize((256, 256), Image.LANCZOS), 'eye.webp', 88)
save(Image.open(SRC + 'clothes/female_sportsuit01/female_sportsuit01_ao.png').convert('L').convert('RGB').resize((1024, 1024), Image.LANCZOS), 'cloth-ao.webp', 75)
save(Image.open(SRC + 'clothes/female_sportsuit01/female_sportsuit01_normal.png').convert('RGB').resize((1024, 1024), Image.LANCZOS), 'cloth-normal.webp', 85)
for k, v in J.items(): print(k, axes(v).round(3))
print({k: (v['n'], v['i'] // 3) for k, v in parts.items()})
