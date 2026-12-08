"""Cut overlapping clouds along their original torn edges, front to back."""
import numpy as np
from scipy import ndimage
from PIL import Image

# Hand-traced guides. Find the lit paper edge and its shadow within a few pixels.
CLOUDS = [
    ('wolke-vorn', 22, [(0,72),(20,61),(44,62),(64,64),(84,55),(105,47),(141,40),(173,40),(200,38),(217,29),(239,19),(255,12),(275,0)]),
    ('wolke-mitte', 15, [(0,108),(39,108),(80,105),(112,101),(140,94),(160,93),(185,99),(214,99),(241,87),(260,77),(282,67),(306,56),(330,51),(360,51),(399,48),(420,41),(443,30),(473,22),(490,13),(512,0)]),
    ('wolke-rechts', 17, [(1140,66),(1160,60),(1176,53),(1190,43),(1204,34),(1226,23),(1249,23),(1277,24),(1295,29),(1308,37),(1337,39),(1361,39),(1382,36),(1402,32),(1421,23),(1443,14),(1460,11),(1485,0)]),
    ('wolke-ueber-dem-see', 12, [
        (250,145),(280,138),(302,132),(329,126),(350,119),(375,124),
        (398,122),(419,115),(438,120),(460,124),(477,126),(501,117),
        (528,115),(547,116),(563,114),(580,110),(599,100),(622,91),
        (649,75),(680,73),(711,75),(734,71),(753,68),(779,69),
        (803,60),(823,51),(847,55),(868,54),(903,69),(926,73),
        (945,78),(969,71),(987,67),(1014,63),(1049,62),(1079,59),
        (1095,56),(1108,49),(1133,40),(1150,30),(1162,25),(1175,14),(1192,0)
    ])
]

def cut_clouds(base):
    pieces = []
    grain_tile = base[148:188,502:598].astype(float)
    grain_tile -= ndimage.gaussian_filter(grain_tile,(4,4,0))
    grain = np.pad(grain_tile,((0,39),(0,95),(0,0)),mode='reflect')
    for name,speed,guide in CLOUDS:
        left, right = guide[0][0],guide[-1][0]+1
        xs = np.arange(left,right)
        expected = np.interp(xs,*np.asarray(guide).T)
        luminance = ndimage.gaussian_filter(base[:170,left:right].mean(axis=2),.85)
        shadow = luminance[:-3] - luminance[3:]
        offsets = np.arange(-5,6)[:,None]
        rows = np.clip(np.rint(expected).astype(int)+offsets,0,len(shadow)-1)
        scores = shadow[rows,np.arange(len(xs))] - .8*np.abs(offsets)
        edge = rows[scores.argmax(axis=0),np.arange(len(xs))]
        edge = ndimage.median_filter(edge,size=3) + 2.5
        h=int(edge.max())+12
        yy = np.arange(h)[:,None]
        # Carry the original soft cast shadow with the torn edge.
        opacity = np.clip((edge+10-yy)/6,0,1)
        # Blend sheets that begin within the picture into the paper behind them.
        if left:
            opacity *= np.clip((xs-left)/70,0,1)
        opacity *= np.clip((right-1-xs)/16,0,1)
        alpha = opacity[:,:,None]
        region = base[:h,left:right]
        rgba = np.dstack((region.copy(),np.uint8(255*opacity)))
        # Save paper beneath the overlap before extracting the next, deeper sheet.
        # Extend the underlying sheet's tone and grain without stretching
        # individual columns of paper when the broad central layer drifts.
        sample_y = edge.astype(int)[None,:]+np.arange(12,18)[:,None]
        tone = ndimage.gaussian_filter1d(base[sample_y,xs].mean(axis=0),9,axis=0)
        fill = np.clip(tone[None,:,:]+grain[yy%grain.shape[0],xs%grain.shape[1]],0,255)
        region[:] = np.rint(region*(1-alpha)+fill*alpha)
        sprite = Image.fromarray(rgba)
        origin = left
        if left==0:
            # Complete the half outside the original frame. Its torn tail will
            # later be visible as the entire sheet crosses the lake.
            tail_width = round(sprite.width*.78)
            tail = sprite.transpose(Image.Transpose.FLIP_LEFT_RIGHT).resize(
                (tail_width,h),Image.Resampling.LANCZOS)
            complete = Image.new('RGBA',(tail_width+sprite.width,h))
            complete.paste(tail,(0,0))
            complete.paste(sprite,(tail_width,0))
            sprite = complete
            origin -= tail_width
        spec = dict(name=name,box=[origin,0,*sprite.size],speed=speed)
        pieces.append((spec,sprite))
    return reversed(pieces)
