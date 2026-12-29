# Makes public/trips/roads.json from Natural Earth's 1:10m roads (src/ne_10m_roads.geojson).
# Each entry is one stretch of road between junctions: lon, lat, then steps, in thousandths of a degree.
import collections, json, math

GAP = 2.0    # km: a loose road end this close to another road is joined to it
ROUGH = 0.15  # km: how far a simplified road may stray from the original


def km(a, b):
    x = (b[0] - a[0]) * math.cos(math.radians((a[1] + b[1]) / 2000))
    return 0.11132 * math.hypot(x, b[1] - a[1])


lines = []
for f in json.load(open('src/ne_10m_roads.geojson'))['features']:
    g = f['geometry']
    if not g or f['properties'].get('featurecla') == 'Ferry':
        continue
    for l in [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']:
        p = []
        for x, y in (c[:2] for c in l):
            q = (round(x * 1000), round(y * 1000))
            if not p or p[-1] != q:
                p.append(q)
        if len(p) > 1:
            lines.append(p)

# Join loose ends to the nearest point of another road
CELL = 50  # thousandths of a degree
grid = collections.defaultdict(list)
uses = collections.Counter()
for n, p in enumerate(lines):
    for q in p:
        grid[q[0] // CELL, q[1] // CELL].append((n, q))
        uses[q] += 1
links = []
for n, p in enumerate(lines):
    for e in (p[0], p[-1]):
        if uses[e] > 1:
            continue
        best = None
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                for m, q in grid.get((e[0] // CELL + i, e[1] // CELL + j), ()):
                    if m != n and km(e, q) < GAP and (not best or km(e, q) < km(e, best)):
                        best = q
        if best:
            links.append([e, best])
lines += links

# Cut the network into stretches that run from one junction to the next
near = collections.defaultdict(set)
for p in lines:
    for a, b in zip(p, p[1:]):
        if a != b:
            near[a].add(b)
            near[b].add(a)
done = set()


def walk(a, b):
    p = [a, b]
    done.add(frozenset((a, b)))
    while len(near[p[-1]]) == 2 and p[-1] != p[0]:
        c = next(q for q in near[p[-1]] if q != p[-2])
        if frozenset((p[-1], c)) in done:
            break
        done.add(frozenset((p[-1], c)))
        p.append(c)
    return p


def thin(p):
    if len(p) < 3:
        return p
    a, b = p[0], p[-1]
    k = math.cos(math.radians(a[1] / 1000))
    dx, dy = (b[0] - a[0]) * k, b[1] - a[1]
    far, at = 0, 0
    for i in range(1, len(p) - 1):
        x, y = (p[i][0] - a[0]) * k, p[i][1] - a[1]
        u = max(0, min(1, (x * dx + y * dy) / (dx * dx + dy * dy))) if dx or dy else 0
        d = 0.11132 * math.hypot(x - u * dx, y - u * dy)
        if d > far:
            far, at = d, i
    # A loop keeps its farthest point, so it never shrinks to nothing
    if far <= ROUGH and a != b:
        return [a, b]
    return thin(p[: at + 1])[:-1] + thin(p[at:])


out = []
for junctions in (True, False):  # the second pass picks up rings with no junction
    for a in sorted(near):
        if junctions and len(near[a]) == 2:
            continue
        for b in sorted(near[a]):
            if frozenset((a, b)) not in done:
                p = thin(walk(a, b))
                row = list(p[0])
                for q, r in zip(p, p[1:]):
                    row += [r[0] - q[0], r[1] - q[1]]
                out.append(row)
json.dump(out, open('../../public/trips/roads.json', 'w'), separators=(',', ':'))
print(len(lines) - len(links), 'roads,', len(links), 'joins,', len(out), 'stretches')
