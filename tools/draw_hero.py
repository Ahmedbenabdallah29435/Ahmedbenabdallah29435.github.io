"""Draws the player outfits and the wardrobe. Run from the repo root: python3 tools/draw_hero.py (needs Pillow)."""
from PIL import Image, ImageDraw
W,H=16,24
HEAD={'down':"""....oooooooo....
...ohhhhhhhho...
..ohhHHHhhhhho..
..ohHHhhhhhhho..
..ohhhhhhhhhho..
..ohhshhsshsho..
..ohssssssssho..
..ossessssesso..
..ossessssesso..
..osrssssssrso..
...osssmmssso...
....oossssoo....""",'side':"""....ooooooo.....
...ohhhhhhho....
..ohhHHhhhhho...
..ohHHhhhhhho...
..ohhhhhhhhho...
..ohhhhhhssso...
..ohhhhhsssso...
..ohhhsssseso...
..ohhsSssseso...
..ohhssssrsso...
...ohssssmso....
....oossoo......""",'up':"""....oooooooo....
...ohhhhhhhho...
..ohhHHHhhhhho..
..ohHHhhhhhhho..
..ohhhhhhhhhho..
..ohhhhhhhhhho..
..ohhhhhhhhhho..
..ohhhhhhhhhho..
..ohhhhhhhhhho..
..ohhhhhhhhhho..
...ohhhhhhhho...
....oossssoo...."""}
BODY={'down':"""...occcddccco...
..occccddcccco..
..oCccccccccCo..
..osoccccccoso..
...ooCccccCoo...""",'side':"""....occccco.....
...occccccdo....
...ocCCccccо....
...ocCCcccco....
....ossCccо.....""".replace('о','o'),'up':"""...occcccccco...
..occcccccccco..
..oCccccccccCo..
..osoccccccoso..
...ooCccccCoo..."""}
LEG={'L':["oppo","oPpo","obbo","oooo"],'R':["oppo","opPo","obbo","oooo"]}
def put(g,x,y,rows):
    for j,r in enumerate(rows):
        for i,c in enumerate(r):
            if c!='.' and 0<=y+j<H and 0<=x+i<W: g[y+j][x+i]=c
def frame(d,f,mod):
    g=[['.']*W for _ in range(H)]
    step=f%2; up=1-step   # bob: lower on passing frames
    top=2-up
    b=18
    if d=='side':
        if f==0 or f==2: put(g,5,b-1+0,["oppppo","oppPpo","oppPpo","obbbbo","oooooo"])
        elif f==1: put(g,3,b,LEG['L'][:3]+["oooo"]); put(g,7,b,["oppo","oppo","obbo","oooo"])
        else: put(g,4,b,["oPPo","oPPo","obbo","oooo"]); put(g,6,b,["oppo","oppo","obbo","oooo"])
    else:
        l=LEG['L'];r=LEG['R']
        put(g,4,b-1,["opppppPo"])
        put(g,4,b-(f==1),l); put(g,8,b-(f==3),r)
    body=BODY[d].split('\n')
    put(g,0,top+12-(0),body)
    if f==1 and d!='side': pass
    put(g,0,top,HEAD[d].split('\n'))
    glasses(g,d,top)
    mod(g,d,top,f)
    return g
def px(g,y,x,s):
    for i,c in enumerate(s):
        if c!='.' and 0<=y<H and 0<=x+i<W: g[y][x+i]=c
def glasses(g,d,t):
    # slim frame: open at the bottom so the cheeks stay visible
    if d=='down': px(g,t+6,3,"ggggssgggg");px(g,t+7,3,"gweggggewg");px(g,t+8,3,"gwegssgewg")
    if d=='side': px(g,t+6,8,"gggg");px(g,t+7,5,"ggggweg");px(g,t+8,8,"gweg")
def suit(g,d,t,f):
    if d=='down':
        px(g,t+12,5,"wwttww");px(g,t+13,5,"Cwttwc");px(g,t+14,6,"wttw");px(g,t+15,7,"tt");px(g,t+16,7,"oc")
    if d=='side': px(g,t+12,8,"wt");px(g,t+13,9,"w")
    if d=='up': px(g,t+12,6,"wwww");px(g,t+15,8,"C");px(g,t+16,8,"C")
def dev(g,d,t,f):
    if d=='side':
        px(g,t+0,4,"oxxxxo")
        for y in(6,7,8,9): px(g,t+y,4,"xxx")
        px(g,t+8,5,"X");px(g,t+12,4,"CCC");px(g,t+13,9,"w")
    else:
        px(g,t+0,3,"oxxxxxxxxo")
        for y in(5,6,7,8): px(g,t+y,1,"ox");px(g,t+y,13,"xo")
        if d=='down': px(g,t+12,5,"CCooCC");px(g,t+13,6,"w..w");px(g,t+15,6,"CCCC")
        else: px(g,t+12,5,"CCCCCC");px(g,t+13,6,"CCCC")
def fan(g,d,t,f):
    for y in range(12,17):
        for x in range(3,13):
            if g[t+y][x] in'cCd': g[t+y][x]='c' if (x//2)%2 else 'R'
    if d=='down': px(g,t+12,7,"yy")
    if d=='up': px(g,t+13,5,"y.yyy");px(g,t+14,5,"y.yoy");px(g,t+15,5,"y.yyy")
def wizard(g,d,t,f):
    hat={'down':["......oooo......","....occcCCo.....","...ocCydcCCo....","..oyyyyyyyyyyo..",".occcccccccccCo.","..oooooooooooo.."],
         'up':["......oooo......","....occcCCo.....","...occcccCCo....","..oyyyyyyyyyyo..",".occcccccccccCo.","..oooooooooooo.."],
         'side':["....oooo........","...occcCCo......","...ocycccCo.....","..oyyyyyyyyo....",".ocCcccccccCo...","..oooooooooo...."]}[d]
    put(g,0,t-1,hat)
    if d=='down': px(g,t+12,6,"yCCy");px(g,t+14,5,"cyccyc");px(g,t+16,4,"yyyyyyyy")
    if d=='up': px(g,t+14,7,"yy");px(g,t+16,4,"yyyyyyyy")
    if d=='side': px(g,t+16,5,"yyyy")
def hunter(g,d,t,f):
    if d=='down':
        px(g,t+2,3,"RRRRRRRRRR");px(g,t+3,3,"RRRRRRRRRR")
        px(g,t+12,4,"wwwsswww");px(g,t+13,6,"wssw");px(g,t+14,6,"wwww");px(g,t+15,6,"wwww");px(g,t+16,5,"kkyykk")
    if d=='up':
        px(g,t+2,3,"RRRRRRRRRR");px(g,t+3,3,"RRRRRRRRRR");px(g,t+4,7,"RR");px(g,t+5,6,"R..R");px(g,t+6,6,"R..R");px(g,t+16,5,"kkkkkk")
    if d=='side':
        px(g,t+2,3,"RRRRRRRRR");px(g,t+3,3,"RRRRRRRRR");px(g,t+3,0,"RRR");px(g,t+4,0,"oRo");px(g,t+5,0,"RR");px(g,t+13,8,"ww");px(g,t+14,8,"ww");px(g,t+16,5,"kkky")
def pirate(g,d,t,f):
    # black hat with a skull, red coat
    hat={'down':["......oooo......","....oohhhhoo....","...ohhhwwhhho...","..ohhhhwwhhhho..",".oyyyyyyyyyyyyo.","..oooooooooooo.."],
         'up':["......oooo......","....oohhhhoo....","...ohhhhhhhho...","..ohhhhhhhhhho..",".oyyyyyyyyyyyyo.","..oooooooooooo.."],
         'side':["....oooo........","...ohhhhoo......","..ohhhhhhho.....",".ohhhhhhhhho....",".oyyyyyyyyyyo...","..oooooooooo...."]}[d]
    put(g,0,t-1,hat)
    if d=='down':
        px(g,t+12,6,"wwww");px(g,t+13,5,"ywwwwy");px(g,t+14,5,"ywwwwy");px(g,t+15,5,"kkyykk")
    if d=='side': px(g,t+13,8,"wy");px(g,t+15,5,"kkky")
def legend(g,d,t,f):
    # golden armour and crown
    crown=["..o.oo.oo.oo.o..","..oyoyyoyyoyo...","..oyyryyyryyo...","..oyyyyyyyyyo..."]
    if d=='side': crown=["..oo.oo.oo......","..oyoyoyyo......","..oyyyryyo......","..oyyyyyyo......"]
    put(g,0,t-1,crown)
    if d=='down': px(g,t+12,6,"YYYY");px(g,t+13,7,"RR");px(g,t+14,7,"RR");px(g,t+16,5,"kkkkkk")
    if d=='up':
        for y in range(12,18): px(g,t+y,5,"RRRRRR")
    if d=='side': px(g,t+12,5,"YYY");px(g,t+13,4,"R");px(g,t+14,4,"R");px(g,t+15,4,"R");px(g,t+16,5,"kkkk")
P0=dict(o='#2f1148',h='#17121f',H='#3d3650',r='#e89a80',L='#9be4f0',s='#f0c596',S='#d09a70',m='#8a3b3b',g='#2f48c8',e='#1a1028',
  w='#ffffff',t='#2c4a8c',y='#ffd166',Y='#fff0bd',d='#ffd166',k='#5a3420',x='#ff6b6b',X='#c8404a',R='#b01c40')
OUTFITS=[
('hoodie',dev,dict(c='#4a7fd0',C='#335fa8',p='#3a3f5c',P='#2b2f48',b='#f4f1ea')),
('suit',suit,dict(c='#2c4270',C='#1c2c50',p='#24365c',P='#1a2746',b='#4a2a1a')),
('football',fan,dict(c='#2a4fb5',C='#1d3a8c',p='#22376e',P='#182853',b='#ffd166')),
('wizard',wizard,dict(c='#7a4fe0',C='#5630ad',p='#5630ad',P='#43248a',b='#ffd166')),
('hunter',hunter,dict(c='#2f6f6a',C='#22524f',p='#8a6a48',P='#6b5035',b='#4a2a1a',R='#c8324a')),
# unlocked by playing
('pirate',pirate,dict(c='#b8283e',C='#861c30',p='#2b2f48',P='#1f2236',b='#4a2a1a')),
('legend',legend,dict(c='#f0b429',C='#c48818',p='#d89a20',P='#a87414',b='#c48818'))]
CH={n:(n,m,p) for n,m,p in OUTFITS}
def img(n,d,f):
    _,mod,pal=CH[n];p={**P0,**pal};g=frame(d,f,mod)
    im=Image.new('RGBA',(W,H))
    for y in range(H):
        for x in range(W):
            if g[y][x]!='.': im.putpixel((x,y),tuple(int(p[g[y][x]][i:i+2],16) for i in(1,3,5))+(255,))
    return im
def wardrobe():
    im=Image.new('RGBA',(20,30));d=ImageDraw.Draw(im)
    r=lambda x0,y0,x1,y1,c:d.rectangle((x0,y0,x1,y1),fill=c)
    O,A,B,C,Y='#2f1148','#c47a42','#a0582f','#7a3f24','#ffd166'
    r(1,0,18,3,O);r(2,1,17,2,A);r(0,3,19,4,O);r(1,3,18,3,A)
    r(1,5,18,28,O);r(2,5,17,27,B)
    for x in(3,11):
        r(x,6,x+5,20,C);r(x+1,7,x+5,19,B);r(x+1,7,x+5,7,A);r(x+1,7,x+1,19,A)
    r(9,5,10,21,O);r(8,13,8,14,Y);r(11,13,11,14,Y)
    r(2,21,17,21,O);r(3,23,16,26,C);r(3,23,16,23,A);r(8,24,11,25,Y)
    r(2,28,4,29,O);r(15,28,17,29,O)
    return im
if __name__=='__main__':
    # one row per outfit; columns: 4 frames each of down, side, up
    sheet=Image.new('RGBA',(W*12,H*len(OUTFITS)))
    for r,(n,_,_) in enumerate(OUTFITS):
        for c,(d,f) in enumerate([(d,f) for d in('down','side','up') for f in range(4)]):
            sheet.paste(img(n,d,f),(c*W,r*H))
    sheet.save('public/hero.png');wardrobe().save('public/wardrobe.png')
