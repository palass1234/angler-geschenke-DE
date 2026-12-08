"""Cut three overlapping clouds along their original torn edges, front to back."""
import numpy as np
from scipy import ndimage
from PIL import Image

# Hand-traced guides. Find the lit paper edge and its shadow within a few pixels.
CLOUDS = [
    ('wolke-vorn', 58, [(0,72),(20,61),(44,62),(64,64),(84,55),(105,47),(141,40),(173,40),(200,38),(217,29),(239,19),(255,12),(275,0)]),
    ('wolke-mitte', 37, [(0,108),(39,108),(80,105),(112,101),(140,94),(160,93),(185,99),(214,99),(241,87),(260,77),(282,67),(306,56),(330,51),(360,51),(399,48),(420,41),(443,30),(473,22),(490,13),(512,0)]),
    ('wolke-rechts', 46, [(1140,66),(1160,60),(1176,53),(1190,43),(1204,34),(1226,23),(1249,23),(1277,24),(1295,29),(1308,37),(1337,39),(1361,39),(1382,36),(1402,32),(1421,23),(1443,14),(1460,11),(1485,0)])
]

def cut_clouds(base):
    pieces = []
    for name,travel,guide in CLOUDS:
        left, right = guide[0][0],guide[-1][0]+1
        xs = np.arange(left,right)
        expected = np.interp(xs,*np.asarray(guide).T)
        luminance = ndimage.gaussian_filter(base[:145,left:right].mean(axis=2),.85)
        shadow = luminance[:-3] - luminance[3:]
        offsets = np.arange(-5,6)[:,None]
        rows = np.clip(np.rint(expected).astype(int)+offsets,0,len(shadow)-1)
        scores = shadow[rows,np.arange(len(xs))] - .8*np.abs(offsets)
        edge = rows[scores.argmax(axis=0),np.arange(len(xs))]
        edge = ndimage.median_filter(edge,size=3) + 2.5
        h=int(edge.max())+3
        yy = np.arange(h)[:,None]
        opacity = np.clip(edge-yy,0,1)
        # The right-hand cloud emerges from behind the larger sheet.
        if left:
            opacity *= np.clip((xs-left)/70,0,1)
        alpha = opacity[:,:,None]
        region = base[:h,left:right]
        rgba = np.dstack((region.copy(),np.uint8(255*opacity)))
        # Save paper beneath the overlap before extracting the next, deeper sheet.
        sample_y = edge.astype(int)+3+np.minimum(np.maximum(edge-yy,0),25).astype(int)
        fill = base[sample_y,xs].copy()
        region[:] = np.rint(region*(1-alpha)+fill*alpha)
        # Overscan the left border so drifting clouds never reveal a straight cut.
        pad = 70 if left==0 else 0
        if pad:
            rgba = np.pad(rgba,((0,0),(pad,0),(0,0)),mode='reflect')
        sprite = Image.fromarray(rgba)
        spec = dict(name=name,box=[left-pad,0,*sprite.size],travel=travel)
        pieces.append((spec,sprite))
    return reversed(pieces)
