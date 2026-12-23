"""Draws the animals of the site as SVG. Each one is a face or a figure made of circles, like the logo."""
import math, random
INK='#17131F'; W,H=1200,800
def svg(name,body,w=W,h=H,defs=''): open(f'art/{name}.svg','w',encoding='utf-8',newline='\n').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{"<defs>"+defs+"</defs>" if defs else ""}{body}</svg>\n')
c=lambda x,y,r,f,e='':f'<circle cx="{x:g}" cy="{y:g}" r="{r:g}" fill="{f}"{e}/>'
p=lambda d,f,e='':f'<path d="{d}" fill="{f}"{e}/>'
def both(s): return s+f'<g transform="translate({W} 0) scale(-1 1)">{s}</g>'
def lens(x,y,w,h):  # almond with the tips up and down
    r=(w*w/4+h*h/4)/w; return f'M{x:g} {y-h/2:g}A{r:g} {r:g} 0 0 1 {x:g} {y+h/2:g}A{r:g} {r:g} 0 0 1 {x:g} {y-h/2:g}Z'
def leaf(x,y,l,w,a,f,v):
    r=(l*l/4+w*w/4)/w
    return f'<g transform="translate({x} {y}) rotate({a})">'+p(f'M0 0A{r:g} {r:g} 0 0 1 {l} 0A{r:g} {r:g} 0 0 1 0 0Z',f)+f'<path d="M0 0H{l*.94:g}" stroke="{v}" stroke-width="5" stroke-linecap="round"/>'+'</g>'

# Jaguar
bg=f'<rect width="{W}" height="{H}" fill="#123B3A"/>'
leaves=''
for x,y,l,w,a,f,v in [(-60,120,520,170,18,'#1C5A52','#123B3A'),(-80,420,470,170,-24,'#17706A','#0E4A47'),(-40,860,560,190,-52,'#1F8A74','#146253'),(120,-60,430,150,62,'#17706A','#0E4A47'),(-120,640,420,130,6,'#F2B134','#C27A12'),(330,-90,330,110,96,'#1F8A74','#146253')]: leaves+=leaf(x,y,l,w,a,f,v)
O='#F7941D'; CR='#FFE7C2'; D='#2A1430'
head=c(600,452,322,O)
ear=c(352,206,96,O)+c(352,206,58,D)+c(366,220,34,'#E4572E')
def ros(x,y,r,a,n=3,gap=34):
    s=f'<g transform="translate({x} {y}) rotate({a})">'+c(0,0,r*.42,'#D9720C')
    for i in range(n):
        t0=i*360/n+gap/2; t1=(i+1)*360/n-gap/2; q=lambda t:(r*math.cos(math.radians(t)),r*math.sin(math.radians(t)))
        (x0,y0),(x1,y1)=q(t0),q(t1); s+=f'<path d="M{x0:.1f} {y0:.1f}A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}" fill="none" stroke="{D}" stroke-width="{r*.46:.1f}" stroke-linecap="round"/>'
    return s+'</g>'
half=ear+''
spots=ros(478,238,34,10)+ros(396,330,36,60)+ros(338,440,34,20)+ros(356,556,32,80)+ros(428,656,28,40)+ros(552,196,25,90)+c(560,262,13,D)+c(530,306,12,D)+c(316,506,12,D)+c(300,392,12,D)+c(420,404,11,D)+c(390,496,12,D)+c(474,714,11,D)
eye=f'<g transform="rotate(12 486 420)">'+p('M396 424C430 366 530 360 574 440C530 476 436 478 396 424Z',D)+p('M416 424C446 384 520 380 556 438C518 462 446 464 416 424Z','#F9E547')+c(490,422,36,'#B7D332')+p(lens(490,422,20,70),D)+c(476,404,8,'#fff')+'</g>'
brow=p('M430 350C470 318 530 322 566 366C530 346 476 342 430 350Z',CR)
muzzle=c(536,590,92,CR)+c(566,664,62,CR)
dots=''.join(c(x,y,7,D) for x,y in [(486,580),(506,612),(470,616),(512,566),(494,646)])
wh=''.join(f'<path d="M{x} {y}Q{x-120} {y+d} {x-230} {y+d*2.4}" fill="none" stroke="{CR}" stroke-width="6" stroke-linecap="round"/>' for x,y,d in [(470,588,-14),(462,616,8),(476,646,26)])
nose=p('M536 494C570 482 630 482 664 494C662 536 624 556 600 566C576 556 538 536 536 494Z','#E4476B')+f'<path d="M600 562V618M600 618C584 648 548 646 532 626M600 618C616 648 652 646 668 626" fill="none" stroke="{D}" stroke-width="11" stroke-linecap="round"/>'
bridge=p('M560 380C572 440 556 478 548 500H652C644 478 628 440 640 380C616 366 584 366 560 380Z','#FFB347')
svg('jaguar',bg+both(leaves)+both(half)+head+bridge+both(spots)+both(eye+brow)+both(muzzle)+both(wh)+both(dots)+nose+c(600,300,17,D)+p(lens(600,236,30,74),D))

# Owl, the tecolote
rnd=random.Random(4)
B='#1B2A6B'
s=f'<rect width="{W}" height="{H}" fill="{B}"/>'+c(600,400,372,'#F6D55C')+c(600,400,372,'#FFE58F',' opacity=".35"')
s+=''.join(c(rnd.uniform(20,1180),rnd.uniform(20,780),rnd.choice([3,4,6]),'#FFF3C4') for _ in range(70) )
s+=c(600,400,372,'#F6D55C')+c(720,250,46,'#EBC23F')+c(812,420,30,'#EBC23F')+c(420,200,34,'#EBC23F')
body=p('M330 820V420C330 330 356 250 392 196C450 236 520 236 600 236C680 236 750 236 808 196C844 250 870 330 870 420V820Z','#5A2A83')
belly=p('M420 820V600C420 500 500 470 600 470C700 470 780 500 780 600V820Z','#C86BD6')
f=''
for r,y in enumerate(range(560,860,52)):
    for k in range(-5,6):
        x=600+k*62+(31 if r%2 else 0)
        if abs(x-600)<190-(20 if r==0 else 0): f+=p(f'M{x-31} {y}A31 31 0 0 0 {x+31} {y}Z',['#F39BD3','#8E3FB0'][r%2])
clip='<clipPath id="b"><path d="M420 820V600C420 500 500 470 600 470C700 470 780 500 780 600V820Z"/></clipPath>'
eye=c(486,384,122,'#F48FB1')+c(486,384,100,'#FFF1DC')+c(486,384,72,'#FF7A1A')+c(486,384,44,INK)+c(470,366,14,'#fff')+''.join(p(lens(486,384-111,14,20),'#5A2A83',f' transform="rotate({a} 486 384)"') for a in range(0,360,24))
wing=p('M330 820V440C290 500 268 600 268 820Z','#3E1C66')
tuft=p('M392 196C372 250 366 300 372 340C410 296 470 262 540 250C480 240 430 226 392 196Z','#3E1C66')
beak=p('M556 420C580 406 620 406 644 420C640 476 620 512 600 532C580 512 560 476 556 420Z','#FFB627')+p('M600 412C620 412 634 414 644 420C640 476 620 512 600 532Z','#E8920C')
s+=both(wing)+body+belly+f'<g clip-path="url(#b)">{f}</g>'+both(tuft)+both(eye)+beak
svg('owl',s,defs=clip)

# Axolotl, with nothing behind
P='#FF8FB1'; P2='#E8557F'
def gill(x,y,a,l):
    s=f'<g transform="translate({x} {y}) rotate({a})"><path d="M0 0Q{l*.5} {-l*.12} {l} 0" fill="none" stroke="{P2}" stroke-width="30" stroke-linecap="round"/>'
    for i in range(1,8):
        t=i/7.4; q=l*t; b=62*(1-abs(t-.6)*.8)
        s+=f'<path d="M{q:.0f} {-l*.24*t*(1-t)*2:.0f}l{-b*.35:.0f} {-b:.0f}M{q:.0f} {-l*.24*t*(1-t)*2:.0f}l{-b*.35:.0f} {b:.0f}" stroke="#C93B6B" stroke-width="15" stroke-linecap="round"/>'
    return s+'</g>'
g=gill(330,300,214,250)+gill(300,410,184,270)+gill(330,520,156,240)
face=p('M300 400C300 250 420 170 600 170C780 170 900 250 900 400C900 560 780 640 600 640C420 640 300 560 300 400Z',P)
bodyx=p('M420 600C420 700 450 780 470 820H730C750 780 780 700 780 600Z','#FF9FBC')
e=c(420,390,34,INK)+c(410,378,11,'#fff')+c(420,478,40,'#FF6F98',' opacity=".55"')
sp=''.join(c(x,y,r,P2,' opacity=".6"') for x,y,r in [(500,236,13),(552,262,8),(470,280,8),(430,310,7)])
m=f'<path d="M470 470Q600 566 730 470" fill="none" stroke="{INK}" stroke-width="13" stroke-linecap="round"/>'
svg('axolotl',both(g)+bodyx+face+both(e+sp)+m)

# The rabbit of the moon
s=f'<rect width="{W}" height="{H}" fill="#7A1F5C"/>'
# Cut paper hanging from the top
for i in range(6):
    x=i*200; col=['#F2B134','#19A89D','#F48FB1'][i%3]
    s+=p(f'M{x+8} 0H{x+192}V104'+''.join(f'a11.5 11.5 0 0 1 -23 0' for _ in range(8))+'Z',col)+''.join(p(lens(x+100,50,18,58),'#7A1F5C',f' transform="rotate({a} {x+100} 50)"') for a in (0,60,120))+c(x+38,50,10,'#7A1F5C')+c(x+162,50,10,'#7A1F5C')
s+=c(600,418,300,'#FBF0D9')+c(470,300,40,'#EFDDBB')+c(780,560,52,'#EFDDBB')+c(800,300,22,'#EFDDBB')
# Agaves on the ground
def agave(x,y,k,f,v): return ''.join(leaf(x,y,l*k,76*k,a,f,v) for a,l in [(-172,250),(-8,250),(-150,290),(-30,290),(-126,320),(-54,320),(-90,340)])
s+=p('M0 700Q300 640 600 690T1200 670V800H0Z','#3B1238')+agave(170,740,1,'#19A89D','#0F6F6B')+agave(1040,730,1.05,'#19A89D','#0F6F6B')
K='#2A1430'
# sitting, seen from the side
rab=p('M430 590C410 470 470 400 570 392C600 340 640 316 690 322C742 330 772 368 766 410C762 444 736 462 706 464C716 500 716 540 704 590Z',K)
rab+=p(lens(596,250,64,220),K,' transform="rotate(-24 596 250)"')+p(lens(664,232,60,216),K,' transform="rotate(-4 664 232)"')
rab+=p(lens(596,256,26,150),'#E4476B',' transform="rotate(-24 596 250)"')+p(lens(664,238,24,150),'#E4476B',' transform="rotate(-4 664 232)"')
rab+=c(428,560,40,'#fff')+c(706,380,17,'#FF9E1B')+c(710,378,8,K)+c(764,400,9,'#E4476B')
rab+=f'<path d="M500 590C486 520 530 470 590 474C640 478 664 520 650 590" fill="none" stroke="#7B4B86" stroke-width="11" stroke-linecap="round"/>'
rab+=''.join(c(x,y,r,'#7B4B86') for x,y,r in [(540,436,9),(500,470,7),(476,520,8),(580,428,7)])
svg('rabbit',s+f'<g transform="translate(-12 98)">{rab}</g>')

# Serpent: the one that stays a drawing
G='#0F8B6D'
path='M150 640H950A110 110 0 0 0 950 420H300A100 100 0 0 1 300 220H760'
s=f'<rect width="{W}" height="{H}" fill="#F9B9C9"/>'
s+=''.join(p(f'M{x} 0h50l-50 50zM{x+50} 0h50v50z','#EE7F9E') for x in range(0,1200,100))+f'<g transform="translate(0 800) scale(1 -1)">'+''.join(p(f'M{x} 0h50l-50 50zM{x+50} 0h50v50z','#EE7F9E') for x in range(0,1200,100))+'</g>'
s+=f'<path d="{path}" fill="none" stroke="{INK}" stroke-width="146" stroke-linecap="round"/><path d="{path}" fill="none" stroke="{G}" stroke-width="118" stroke-linecap="round"/>'
s+=f'<path d="{path}" fill="none" stroke="#F4F1DE" stroke-width="62" stroke-dasharray="44 56"/><path d="{path}" fill="none" stroke="#E4572E" stroke-width="30" stroke-dasharray="44 56"/>'
s+=p('M800 112H900C1000 112 1056 164 1056 222C1056 282 1000 328 900 328H800C740 328 706 290 690 293V147C706 150 740 112 800 112Z',INK)+p('M804 128H898C986 128 1040 172 1040 222C1040 270 986 312 898 312H804C750 312 720 279 690 279V161C720 161 750 128 804 128Z','#12A581')
s+=c(900,196,34,'#FFF1DC')+p(lens(904,196,16,54),INK)+c(1000,206,7,INK)
s+=f'<path d="M920 262H1024" stroke="{INK}" stroke-width="10" stroke-linecap="round"/><path d="M1040 244H1096M1096 244L1130 220M1096 244L1130 268" stroke="#E4572E" stroke-width="12" stroke-linecap="round" fill="none"/>'
s+=''.join(p(lens(x,150-(6 if i%2 else 0),30,92),col,f' transform="rotate({a} {x} 176)"') for i,(x,a,col) in enumerate([(760,-34,'#E4572E'),(790,-20,'#2456C7'),(822,-6,'#E4572E')]))
s+=p('M84 640L30 600V680Z',INK)+c(150,640,0,INK)
svg('serpent',s)
