from PIL import Image, ImageDraw, ImageFont
R='/home/claude/t3d/revision3/'
filas=[('Grecia · olivares, cipreses y matorral (tráiler 0–8,2 s)',['olimpo/v3/cuadro-1.0','olimpo/v3/cuadro-5.0','olimpo/v3/cuadro-7.8']),
 ('Egipto · palmerales, campos y dunas (8,2–16,4 s)',['nilo/v3/cuadro-1.0','nilo/v3/cuadro-5.0','nilo/v3/cuadro-7.8']),
 ('Japón · cedros, pinos y arrozales; ocaso tras el Fuji (16,4–25,8 s)',['yokai/v3/cuadro-1.0','yokai/v3/cuadro-5.0','yokai/v3/cuadro-7.8']),
 ('Vuelo nocturno · llegada a los fiordos con luna (25,8–30,2 s)',['globo/v3/vuelo-1.6','globo/v3/vuelo-3.0','globo/v3/vuelo-4.4']),
 ('Escandinavia · pinos y abedules; drakkar con cubierta (30,2–38,5 s)',['asgard/v3/cuadro-1.0','asgard/v3/cuadro-5.0','asgard/v3/cuadro-7.8']),
 ('Teotihuacan · nopales, magueyes, pirules y milpas (38,5–46,8 s)',['quintosol/v3/cuadro-1.0','quintosol/v3/cuadro-5.0','quintosol/v3/cuadro-7.8']),
 ('China · pinos y bambú al amanecer (46,8–55 s)',['jade/v3/cuadro-1.0','jade/v3/cuadro-5.0','jade/v3/cuadro-7.8']),
 ('Cierre · mar de nubes, clímax del sol a 4,5 s = 59,5 s (55–64 s)',['globo/v3/cierre-0','globo/v3/cierre-4.5','globo/v3/cierre-7.6'])]
w,h=640,360; top=44
img=Image.new('RGB',(3*w+40,len(filas)*(h+top)+20),(16,16,18)); d=ImageDraw.Draw(img)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24)
for i,(t,ims) in enumerate(filas):
  y=10+i*(h+top); d.text((20,y+8),t,fill=(235,225,205),font=f)
  for j,n in enumerate(ims): img.paste(Image.open(R+n+'.jpg').resize((w,h),Image.LANCZOS),(20+j*w,y+top))
img.save(R+'hoja-de-contacto.jpg',quality=88); print(img.size)
