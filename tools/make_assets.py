"""Draws the small world sprites and the sound effects. Run from the repo root: python3 tools/make_assets.py (needs Pillow)."""
import math, random, struct, wave
from PIL import Image, ImageDraw

O, A, B, C, Y = '#2f1148', '#c47a42', '#a0582f', '#6b3a24', '#ffd166'
PAL = {'o': O, 'a': A, 'b': B, 'c': C, 'y': Y, 'Y': '#fff0bd', 'w': '#ffffff', 'W': '#f6ecbb', 'p': '#f0a08c',
       'r': '#d8344a', 'R': '#9c2038', 'g': '#5fb548', 'G': '#3c8a3a', 'k': '#1c1826', 's': '#9a94b0', 'S': '#6a6484',
       'u': '#4a7fd0', 'U': '#2f58a0', 'f': '#ff8a3c', 'n': '#3aa6e8', 'e': '#3a2114'}


def grid(rows, w=None):
    rows = [r for r in rows.strip('\n').split('\n')]
    w = w or max(map(len, rows))
    im = Image.new('RGBA', (w, len(rows)))
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c not in '. ':
                im.putpixel((x, y), tuple(int(PAL[c][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
    return im


def sheet(frames, path):
    w, h = frames[0].size
    im = Image.new('RGBA', (w * len(frames), h))
    for i, f in enumerate(frames):
        im.paste(f, (i * w, 0))
    im.save(path)


def chest():
    body = """
.oooooooooooooooooooo.
.obbbybbbbbbbbbbybbbo.
.obbbybbbyyybbbbybbbo.
.obbbybbyooybbbbybbbo.
.obbbybbyooybbbbybbbo.
.obbbybbbyyybbbbybbbo.
.occcybccccccccbyccco.
.oooooooooooooooooooo."""
    lid = """
...oooooooooooooooo...
..obbbbbbbbbbbbbbbbo..
.oabbybbbbbbbbbbybbao.
.oabbybbbbbbbbbbybbao.
.oyyyyyyyYYyyyyyyyyyo."""
    frames = []
    for state in range(3):
        im = Image.new('RGBA', (22, 22))
        b = grid(body[1:], 22)
        l = grid(lid[1:], 22)
        if state == 0:
            im.paste(b, (0, 14), b); im.paste(l, (0, 10), l)
        else:
            d = ImageDraw.Draw(im)
            up = 7 if state == 1 else 3
            l = l.resize((22, 5 if state == 1 else 7), 0)
            im.paste(l, (0, up), l)
            d.rectangle((1, 11, 20, 14), fill=O)
            d.rectangle((2, 12, 19, 14), fill='#4a2436')
            if state == 2:
                for x in range(3, 19):
                    d.line((x, 12 - (x * 7 % 3), x, 14), fill=(Y if x % 3 else '#fff0bd'))
                d.point([(6, 9), (12, 8), (16, 9)], fill='#ffffff')
                d.rectangle((8, 11, 9, 12), fill='#d8344a'); d.rectangle((14, 11, 15, 12), fill='#3aa6e8')
            im.paste(b, (0, 14), b)
        frames.append(im)
    sheet(frames, 'public/chest.png')


def cat():
    head = """
..........o...o.
.........owo.owo
.oo......owwwwwo
owwo.....owkwkwo
owo......owwpwwo
owo.ooooooowwwo.
owwowwwwwwwwwo.."""
    legs = ["""
.owwwwwwwwwwwo..
..owwwwwwwwwwo..
..owoowoowoowo..
..oo..oo.oo.oo..""", """
.owwwwwwwwwwwo..
..owwwwwwwwwwo..
.owoowooowoowo..
.oo..oo.oo...oo.""", """
.owwwwwwwwwwwo..
..owwwwwwwwwwo..
...owowo.owowo..
...oo.oo..oo.oo."""]
    sit = """
.....o...o......
....owo.owo.....
....owwwwwo.....
....owkwkwo.....
....owwpwwo.....
.....owwwo......
....owwwwwo.....
....owwwwwwo.oo.
...owwwwwwwoowwo
...owwwwwwwo.owo
...owowowwwoowo.
...oooooooooooo."""
    fs = [grid(sit[1:], 16)] + [grid(head[1:] + l, 16) for l in (legs[0], legs[1], legs[0], legs[2])]
    out = []
    for f in fs:
        im = Image.new('RGBA', (16, 12)); im.paste(f, (0, 12 - f.height)); out.append(im)
    # patches of colour so Mimi stands out on the pale floor
    for i, im in enumerate(out):
        px = im.load()
        for (x, y) in ([(5, 2), (6, 2), (5, 7), (6, 7), (5, 8), (9, 9), (8, 9)] if i == 0 else [(10, 3), (11, 3), (5, 7), (6, 7), (7, 7), (6, 8), (1, 4)]):
            if px[x, y][:3] == (255, 255, 255): px[x, y] = (232, 150, 72, 255)
    sheet(out, 'public/cat.png')


def fireplace():
    rng = random.Random(4); frames = []
    for f in range(4):
        im = Image.new('RGBA', (28, 27)); d = ImageDraw.Draw(im)
        d.rectangle((3, 0, 24, 6), fill=O); d.rectangle((4, 1, 23, 6), fill='#8f88a8')
        d.rectangle((0, 6, 27, 10), fill=O); d.rectangle((1, 7, 26, 9), fill=A); d.line((1, 7, 26, 7), fill='#e8a868')
        d.rectangle((1, 10, 26, 26), fill=O); d.rectangle((2, 11, 25, 25), fill='#8f88a8')
        for y, off in ((13, 0), (17, 4), (21, 0), (3, 2)):
            for x in range(2 + off, 26, 7):
                if y != 3 or 4 <= x <= 20: d.rectangle((x, y, x + 3, y + 1), fill='#6a6484')
        d.rectangle((7, 13, 20, 26), fill=O); d.rectangle((8, 14, 19, 25), fill='#1c1020')
        for x in range(9, 19):
            h = 3 + rng.randrange(6) - abs(x - 14) // 2
            for y in range(max(1, h)):
                d.point((x, 23 - y), fill='#fff0bd' if y < h - 4 else Y if y < h - 2 else '#ff8a3c')
        d.rectangle((9, 24, 18, 25), fill=C); d.line((10, 24, 17, 24), fill=B)
        frames.append(im)
    sheet(frames, 'public/fireplace.png')


def mailbox():
    grid("""
..oooooooo....
.orrrrrrrro.oo
orrRRRRrrrroyo
orRooooRrrroyo
orRowwoRrrroyy
orRowwoRrrroo.
orRooooRrrro..
orrRRRRrrrro..
orrrrrrrrrro..
orrrrrrrrrro..
oooooooooooo..
....obbo......
....obbo......
....obbo......
....obbo......
....obbo......
....obbo......
..gGobboGg....
..oooooooo....""".strip('\n'), 14).save('public/mailbox.png')


def projects():
    W, H = 28, 22; out = []
    def base(sky):
        im = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(im)
        d.rectangle((0, 0, W - 1, H - 1), fill=O); d.rectangle((1, 1, W - 2, H - 2), fill=Y); d.rectangle((2, 2, W - 3, H - 3), fill=O)
        d.rectangle((3, 3, W - 4, H - 4), fill=sky); return im, d
    # real estate: houses with a "for rent" sign
    im, d = base('#9be4f0'); d.rectangle((3, 15, 24, 18), fill='#5fb548')
    d.polygon([(5, 10), (10, 5), (15, 10)], fill='#d8344a'); d.rectangle((6, 10, 14, 16), fill='#f6ecbb'); d.rectangle((9, 12, 11, 16), fill=C); d.rectangle((12, 11, 13, 12), fill='#4a7fd0')
    d.rectangle((17, 8, 22, 16), fill='#c47a42')
    for x in (18, 21):
        for y in (9, 11, 13): d.point((x, y), fill='#fff0bd')
    out.append(im)
    # microservices: gateway linked to services
    im, d = base('#171034')
    for x, y in ((6, 6), (6, 15), (21, 6), (21, 15)): d.line((13, 10, x, y), fill='#9a94b0')
    for (x, y), c in zip(((5, 5), (5, 14), (20, 5), (20, 14)), ('#5fb548', '#d8344a', '#3aa6e8', '#ff8a3c')): d.rectangle((x, y, x + 3, y + 3), fill=c)
    d.rectangle((11, 8, 16, 13), fill=Y); d.rectangle((13, 10, 14, 11), fill=O); out.append(im)
    # ski station: mountain, skier and cable
    im, d = base('#7fc4f0'); d.polygon([(3, 18), (11, 5), (19, 18)], fill='#9a94b0'); d.polygon([(8, 10), (11, 5), (14, 10), (11, 9)], fill='#ffffff')
    d.polygon([(3, 18), (24, 11), (24, 18)], fill='#ffffff'); d.line((3, 4, 24, 8), fill=O); d.rectangle((17, 7, 20, 9), fill='#d8344a')
    d.rectangle((17, 10, 18, 12), fill='#d8344a'); d.point((18, 9), fill='#f0c596'); d.line((15, 15, 20, 13), fill=O); d.line((17, 13, 18, 13), fill=O); out.append(im)
    # smart municipality: town hall
    im, d = base('#f0a08c'); d.rectangle((3, 16, 24, 18), fill='#6a6484'); d.polygon([(6, 9), (13, 5), (14, 5), (21, 9)], fill='#f6ecbb'); d.rectangle((7, 9, 20, 15), fill='#e0cf90')
    for x in (8, 11, 15, 18): d.rectangle((x, 10, x + 1, 15), fill='#ffffff')
    d.rectangle((13, 11, 14, 15), fill=C); d.line((6, 9, 21, 9), fill=A); d.line((13, 3, 13, 5), fill=O); d.rectangle((14, 3, 16, 4), fill='#d8344a'); out.append(im)
    sheet(out, 'public/projects.png')


def skills():
    icons = ["""
....f..f....
...f..f.....
....f..f....
.....ff.....
............
.wwwwwwww...
.wuuuuuuwww.
.wuuuuuuw.w.
.wuuuuuuwww.
..wuuuuw....
...wwww.....
.wwwwwwwww..""", """
.........gg.
.....ggggg..
...gggggwg..
..ggggggwg..
.ggggggwgg..
.gggggwggg..
.ggggwgggg..
.gggwgggg...
..gwggggg...
..wggggg....
.wGGGG......
.w..........""", """
....rrRR....
..rrrrRRRR..
.rrrrwwRRRR.
.rrrrwwRRRR.
.rrrwwwwRRR.
.rrrwrRwRRR.
.rrwwrRwwRR.
..rwwwwwwR..
..rwrrRRwR..
...rrrRRR...
....rrRR....
.....rR.....""", """
.....nn.....
.....nn.....
..nn.nn.nn..
..nn.nn.nn..
............
nn.nn.nn.nn.
nn.nn.nn.nnn
nnnnnnnnnnn.
nwnnnnnnnnn.
nnnnnnnnnn..
.nnnnnnnn...
..nnnnn.....""", """
.uuuuuuuuuu.
uuuwwwuuuuuu
uuwuuuwuuuuu
uwuuuuuuuuuu
uwuuuuuwuuwu
uwuuuuwwwwww
UwUUUUUwUUwU
UwUUUUUUUUUU
UUwUUUwUUUUU
UUUwwwUUUUUU
UUUUUUUUUUUU
.UUUUUUUUUU.""", """
yyyyyyyyyyyy
yyyyyyyyyyyy
yyyyyyyyyyyy
yyyyyyyyyyyy
yyyykyykkkyy
yyyykykyyyyy
yyyykykyyyyy
yyyykyykkyyy
yykykyyyykyy
yykykyyyykyy
yyykyykkkyyy
yyyyyyyyyyyy"""]
    out = []
    for g in icons:  # dark outline keeps the icons readable on the patterned floor
        g = grid(g.strip('\n'), 12); im = Image.new('RGBA', (14, 14)); dark = Image.new('RGBA', g.size, O)
        for dx in (0, 1, 2):
            for dy in (0, 1, 2): im.paste(dark, (dx, dy), g)
        im.paste(g, (1, 1), g); out.append(im)
    sheet(out, 'public/skills.png')


def sound(name, seconds, fn, rate=22050):
    with wave.open(f'public/sounds/{name}.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); n = int(seconds * rate)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, fn(i / rate) * min(1, (n - i) / 200))) * 30000)) for i in range(n)))


def sounds():
    rng = random.Random(1); tone = lambda t, f: math.sin(2 * math.pi * f * t)
    low = [0.0]
    def step(t):
        low[0] += 0.12 * (rng.uniform(-1, 1) - low[0]); return (low[0] * 1.6 + tone(t, 95) * 0.5) * math.exp(-t * 60)
    sound('step', 0.08, step)
    sound('blip', 0.035, lambda t: (0.4 if tone(t, 520) > 0 else -0.4) * math.exp(-t * 60))
    notes = (659, 880, 1319)
    sound('pickup', 0.4, lambda t: (0.5 * tone(t, notes[min(2, int(t / 0.08))]) + 0.15 * tone(t, 2 * notes[min(2, int(t / 0.08))])) * math.exp(-max(0, t - 0.16) * 12))
    phase = [0.0]
    def meow(t):
        u = t / 0.5; phase[0] += (520 + 330 * math.sin(math.pi * min(1, u * 1.15))) / 22050
        p = 2 * math.pi * phase[0]; return (math.sin(p) + 0.5 * math.sin(2 * p) + 0.3 * math.sin(3 * p)) * 0.35 * math.sin(math.pi * u) ** 0.7
    sound('meow', 0.5, meow)


if __name__ == '__main__':
    for make in (chest, cat, fireplace, mailbox, projects, skills, sounds): make()
