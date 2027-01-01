# Makes public/trips/roads.json from Natural Earth's 1:10m roads (src/ne_10m_roads.geojson), or rails.json from its
# railroads (src/ne_10m_railroads.geojson) with: python3 roads.py rails. Below, "road" means either.
# Each railway stretch starts with the country it is in, so a train can stay out of the others.
# Each entry is one stretch of road between junctions: lon, lat, then steps, in thousandths of a degree.
import collections, json, math, sys

RAILS = sys.argv[1:] == ['rails']

GAP = 2.0    # km: a loose road end this close to another road is joined to it
ROUGH = 0.15  # km: how far a simplified road may stray from the original


def km(a, b):
    x = (b[0] - a[0]) * math.cos(math.radians((a[1] + b[1]) / 2000))
    return 0.11132 * math.hypot(x, b[1] - a[1])


lines = []
for f in json.load(open('src/ne_10m_railroads.geojson' if RAILS else 'src/ne_10m_roads.geojson'))['features']:
    g = f['geometry']
    # Some ferries are filed as roads, and only their type gives them away
    if not g or 'Ferry' in (f['properties'].get('featurecla') or '') + (f['properties'].get('type') or ''):
        continue
    for l in [g['coordinates']] if g['type'] == 'LineString' else g['coordinates']:
        p = []
        for x, y in (c[:2] for c in l):
            q = (round(x * 1000), round(y * 1000))
            if not p or p[-1] != q:
                p.append(q)
        if len(p) > 1:
            lines.append(p)

# Where two roads cross, or a loose end stops near another road, both get a shared point so a route can turn there.
# The source often leaves that point out.
CELL = 50  # thousandths of a degree
grid = collections.defaultdict(list)
uses = collections.Counter()
for n, p in enumerate(lines):
    uses.update(p)
    for i, (a, b) in enumerate(zip(p, p[1:])):
        for x in range(min(a[0], b[0]) // CELL, max(a[0], b[0]) // CELL + 1):
            for y in range(min(a[1], b[1]) // CELL, max(a[1], b[1]) // CELL + 1):
                grid[x, y].append((n, i))
extra = collections.defaultdict(list)  # (road, step) -> points to add along that step


def crossing(a, b, c, d):
    ux, uy, vx, vy = b[0] - a[0], b[1] - a[1], d[0] - c[0], d[1] - c[1]
    det = ux * vy - uy * vx
    if not det:
        return None
    t = ((c[0] - a[0]) * vy - (c[1] - a[1]) * vx) / det
    u = ((c[0] - a[0]) * uy - (c[1] - a[1]) * ux) / det
    return (round(a[0] + t * ux), round(a[1] + t * uy)) if 0 <= t <= 1 and 0 <= u <= 1 else None


crossed = set()
for cell in grid.values():
    for k, (n, i) in enumerate(cell):
        a, b = lines[n][i : i + 2]
        for m, j in cell[:k]:
            c, d = lines[m][j : j + 2]
            if m == n or a in (c, d) or b in (c, d) or (n, i, m, j) in crossed:
                continue
            q = crossing(a, b, c, d)
            if q:
                crossed.add((n, i, m, j))
                extra[n, i].append(q)
                extra[m, j].append(q)


def closest(e, a, b):
    k = math.cos(math.radians(e[1] / 1000))
    dx, dy = (b[0] - a[0]) * k, b[1] - a[1]
    u = max(0, min(1, ((e[0] - a[0]) * k * dx + (e[1] - a[1]) * dy) / (dx * dx + dy * dy)))
    return (round(a[0] + u * (b[0] - a[0])), round(a[1] + u * (b[1] - a[1])))


links = []
for n, p in enumerate(lines):
    for e in (p[0], p[-1]):
        if uses[e] > 1:
            continue
        best = None
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                for m, k in grid.get((e[0] // CELL + i, e[1] // CELL + j), ()):
                    if m != n:
                        q = closest(e, *lines[m][k : k + 2])
                        if km(e, q) < GAP and (not best or km(e, q) < km(e, best[0])):
                            best = q, m, k
        if best:
            links.append([e, best[0]])
            extra[best[1:]].append(best[0])
for n, p in enumerate(lines):
    lines[n] = [p[0]]
    for i, (a, b) in enumerate(zip(p, p[1:])):
        lines[n] += sorted(extra.get((n, i), ()), key=lambda q: km(a, q)) + [b]
lines += links

# Cut the network into stretches that run from one junction to the next
near = collections.defaultdict(set)
for p in lines:
    for a, b in zip(p, p[1:]):
        if a != b:
            near[a].add(b)
            near[b].add(a)

# Some places only have a short road that touches no other. Join each separate piece to the nearest one,
# unless there is sea between them
REACH = 25.0  # km
world = json.load(open('../../public/trips/world-10m.json'))
(sx, sy), (tx, ty) = world['transform']['scale'], world['transform']['translate']
used = collections.Counter()


def count(x):
    for y in x:
        count(y) if isinstance(y, list) else used.update([y if y >= 0 else ~y])


for g in world['objects']['countries']['geometries']:
    count(g.get('arcs', []))
coast = collections.defaultdict(list)
for n, arc in enumerate(world['arcs']):
    if used[n] != 1:  # an arc shared by two countries is a border, not a shore
        continue
    x = y = 0
    p = []
    for dx, dy in arc:
        x, y = x + dx, y + dy
        p.append(((x * sx + tx) * 1000, (y * sy + ty) * 1000))
    for a, b in zip(p, p[1:]):
        for i in range(int(min(a[0], b[0]) // CELL), int(max(a[0], b[0]) // CELL) + 1):
            for j in range(int(min(a[1], b[1]) // CELL), int(max(a[1], b[1]) // CELL) + 1):
                coast[i, j].append((a, b))


def wet(a, b):
    for i in range(min(a[0], b[0]) // CELL, max(a[0], b[0]) // CELL + 1):
        for j in range(min(a[1], b[1]) // CELL, max(a[1], b[1]) // CELL + 1):
            if any(crossing(a, b, c, d) for c, d in coast.get((i, j), ())):
                return True
    return False


group = {}


def top(q):
    while group.setdefault(q, q) != q:
        group[q] = group[group[q]]
        q = group[q]
    return q


for a in near:
    for b in near[a]:
        group[top(a)] = top(b)
size = collections.Counter(top(q) for q in near)
spots = collections.defaultdict(list)
for q in near:
    spots[q[0] // 250, q[1] // 250].append(q)
piece = {q: top(q) for q in near}
gaps = []
ends = []
for a in near:
    if size[piece[a]] > 2000:  # the big networks are reached from the small ones
        continue
    wide = 1 + int(REACH / (27.8 * max(0.1, math.cos(math.radians(a[1] / 1000)))))
    best = {}
    for i in range(-wide, wide + 1):
        for j in (-1, 0, 1):
            for b in spots.get((a[0] // 250 + i, a[1] // 250 + j), ()):
                k = piece[b]
                if k != piece[a] and km(a, b) < min(REACH, best.get(k, (REACH,))[0]):
                    best[k] = (km(a, b), a, b)
    gaps += best.values()
    if best and len(near[a]) == 1:
        ends.append(min(best.values()))
filled = 0
# Every loose end of a piece is joined, or it could only be reached from its far end
for n, (d, a, b) in enumerate(sorted(ends) + sorted(gaps)):
    if (n < len(ends) or top(a) != top(b)) and b not in near[a] and not wet(a, b):
        group[top(a)] = top(b)
        near[a].add(b)
        near[b].add(a)
        filled += 1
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
if RAILS:
    from shapely import STRtree, points
    from shapely.geometry import Polygon

    arcs = []
    for arc in world['arcs']:
        x = y = 0
        arcs.append([((x := x + dx) * sx + tx, (y := y + dy) * sy + ty) for dx, dy in arc])
    code = {n: cc for cc, _, n in json.load(open('../../public/trips/countries.json'))}
    shapes, names = [], []
    for g in world['objects']['countries']['geometries']:
        if not g.get('arcs') or g.get('id') not in code:
            continue
        for part in [g['arcs']] if g['type'] == 'Polygon' else g['arcs']:
            rings = [[q for i in r for q in (arcs[i] if i >= 0 else arcs[~i][::-1])] for r in part]
            if len(rings[0]) > 3:
                shapes.append(Polygon(rings[0], [r for r in rings[1:] if len(r) > 3]).buffer(0))
                names.append(code[g['id']])
    at, whose = [], []
    for n, row in enumerate(out):
        x, y = row[:2]
        walkway = [(x, y)] + [(x := x + row[i], y := y + row[i + 1]) for i in range(2, len(row), 2)]
        for (a, b), (c, d) in zip(walkway, walkway[1:]):  # three places along each step
            for u in (0.2, 0.5, 0.8):
                at.append(((a + (c - a) * u) / 1000, (b + (d - b) * u) / 1000))
                whose.append((n, math.hypot(c - a, d - b)))
    votes = collections.defaultdict(collections.Counter)
    for p, s in zip(*STRtree(shapes).query(points(at), predicate='intersects')):
        votes[whose[p][0]][names[s]] += whose[p][1]
    for n, row in enumerate(out):
        row.insert(0, votes[n].most_common(1)[0][0] if votes[n] else '')
json.dump(out, open('../../public/trips/' + ('rails.json' if RAILS else 'roads.json'), 'w'), separators=(',', ':'))
print(len(lines) - len(links), 'roads,', len(crossed), 'crossings,', len(links), 'joins,', filled, 'gaps,', len(out), 'stretches')
