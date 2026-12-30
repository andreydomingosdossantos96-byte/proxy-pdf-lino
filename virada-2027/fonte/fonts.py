import sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
B=sys.argv[1]; O=sys.argv[2]
P=B+'/npm/node_modules/@fontsource-variable/'
def mk(src,axes,out):
    f=TTFont(P+src); print(out,{a.axisTag:(a.minValue,a.maxValue) for a in f['fvar'].axes})
    ax={a.axisTag:axes.get(a.axisTag,a.defaultValue) for a in f['fvar'].axes}
    f=instancer.instantiateVariableFont(f,ax); f.flavor=None; f.save(O+'/'+out)
mk('mona-sans/files/mona-sans-latin-wdth-normal.woff2',dict(wght=900,wdth=125),'mona900w.ttf')
mk('mona-sans/files/mona-sans-latin-wdth-normal.woff2',dict(wght=600,wdth=125),'mona600w.ttf')
mk('mona-sans/files/mona-sans-latin-wdth-normal.woff2',dict(wght=800,wdth=100),'mona800.ttf')
mk('archivo/files/archivo-latin-wdth-normal.woff2',dict(wght=900,wdth=125),'arch900w.ttf')
mk('archivo/files/archivo-latin-wdth-normal.woff2',dict(wght=800,wdth=100),'arch800.ttf')
mk('archivo/files/archivo-latin-wdth-normal.woff2',dict(wght=600,wdth=125),'arch600w.ttf')
mk('hubot-sans/files/hubot-sans-latin-wdth-normal.woff2',dict(wght=900,wdth=125),'hub900w.ttf')
mk('roboto-flex/files/roboto-flex-latin-full-normal.woff2',dict(wght=1000,wdth=151,opsz=144),'rob1000w.ttf')
mk('anybody/files/anybody-latin-wdth-normal.woff2',dict(wght=900,wdth=150),'any900w.ttf')
