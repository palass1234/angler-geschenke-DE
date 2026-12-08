"""Rebuild the background, transparent cutouts and animation anchors from cuts.txt."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
from clouds import cut_clouds

source = Path(__file__).resolve().parent
assets = source.parent / 'assets'
master = Image.open(assets / 'begegnung.webp').convert('RGB')
base = np.array(master)
atlas = Image.new('RGBA', (1024, 2048))
manifest = []
ax = ay = 2
row = 0

def pack(spec,sprite):
    global ax,ay,row
    w,h=sprite.size
    if ax+w+2>atlas.width:
        ax=2
        ay+=row+4
        row=0
    assert ay+h<atlas.height
    atlas.paste(sprite,(ax,ay))
    manifest.append(dict(spec,atlas=[ax,ay]))
    ax+=w+4
    row=max(row,h)

for spec,sprite in cut_clouds(base):
    pack(spec,sprite)

def point(value):
    return tuple(map(int, value.split(',')))

for line in (source / 'cuts.txt').read_text().splitlines():
    if not line or line.startswith('#'):
        continue
    name, root, tip, travel, outline = line.split('|')
    points = [point(pair) for pair in outline.split()]
    x = max(0, min(p[0] for p in points) - 2)
    y = max(0, min(p[1] for p in points) - 2)
    r = min(master.width, max(p[0] for p in points) + 3)
    b = min(master.height, max(p[1] for p in points) + 3)
    w, h = r-x, b-y
    mask = Image.new('L', (w*4, h*4))
    ImageDraw.Draw(mask).polygon([((u-x)*4,(v-y)*4) for u,v in points], fill=255)
    mask = mask.resize((w,h), Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.35))
    sprite = master.crop((x,y,r,b)).convert('RGBA')
    if name.startswith('schilf'):
        colors = np.asarray(sprite).astype(float)
        # Exclude cool water and forest visible between the seedhead's paper barbs.
        warmth = np.clip((colors[:,:,0]-colors[:,:,2]-8)/24,0,1)
        mask = Image.fromarray((np.asarray(mask)*warmth).astype('uint8'))
    sprite.putalpha(mask)

    # Reconstruct the narrow space revealed by each moving edge with adjacent paper grain.
    left, top = max(0,x-30), max(0,y-30)
    region = base[top:min(master.height,b+30),left:min(master.width,r+30)]
    alpha = np.zeros(region.shape[:2])
    alpha[y-top:b-top,x-left:r-left] = np.asarray(mask)/255
    removed = ndimage.binary_dilation(alpha>.2,iterations=1)
    near = ndimage.distance_transform_edt(removed, return_distances=False, return_indices=True)
    gy,gx = np.indices(alpha.shape)
    sy = np.clip(near[0]+np.rint(.55*(near[0]-gy)).astype(int),0,region.shape[0]-1)
    sx = np.clip(near[1]+np.rint(.55*(near[1]-gx)).astype(int),0,region.shape[1]-1)
    fill = region[sy,sx].astype(float)
    smooth = ndimage.gaussian_filter(fill,(1.2,1.2,0))
    amount = alpha[:,:,None]
    region[:] = np.rint(region*(1-amount)+amount*(fill*.55+smooth*.45)).astype('uint8')

    pack(dict(name=name, box=[x,y,w,h], root=point(root), tip=point(tip),
              travel=float(travel)), sprite)

# The moving sky passes behind the rod tip and the tallest trees at the right.
foreground = master.crop((1024,99,1536,164)).convert('RGBA')
tone = np.asarray(foreground).astype(float)[:,:,:3].mean(axis=2)
foreground.putalpha(Image.fromarray(np.uint8(255*np.clip((170-tone)/28,0,1))))
pack(dict(name='ufer-silhouette',box=[1024,99,*foreground.size],
          root=(1024,99),tip=(1024,163),travel=0),foreground)

Image.fromarray(base).save(assets/'papiergrund.webp',quality=95,method=6)
atlas.crop((0,0,atlas.width,ay+row+2)).save(assets/'papierschnitte.webp',lossless=True,method=6)
(assets/'wind.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
