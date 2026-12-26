# carros e gente do jogo: python vida.py pasta carro|onibus|homem|mulher alta|leve   (1 unidade = 0,1 no jogo; frente em -Y)
import sys
from base import *
import bmesh
from mathutils import Vector
pasta, tipo, nivel = sys.argv[1:4]; LEVE = nivel == 'leve'; PI = math.pi
mt = lambda n, c, mancha=.08, fio=.2: material(n, hx(c), mancha, fio, None, False)
M = {n: mt(n, c) for n, c in dict(lata='#F2F2F2', roupa='#F0F0F0', pele='#F2F2F2', calca='#F0F0F0', vidro='#9CCBE0', pneu='#3A3A3E', aro='#D9DDE0', cromo='#C9CED2', luz='#FFF3BF', re='#E8564A', faixa='#F7C93F', escuro='#55606A', cabelo='#5A3A28', sapato='#6B4A38', olho='#2B1D16', boca='#B5524A', letra='#FFF6D8').items()}
def fecha(o, m, bev=0):
    o.data.materials.clear(); o.data.materials.append(M[m])
    if bev and not LEVE: x = o.modifiers.new('b', 'BEVEL'); x.width = bev; x.segments = 2 if bev >= .06 else 1; x.limit_method = 'ANGLE'
    obs.append(o); return o
def caixa(w, d, h, x, y, z, m, bev=.02, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=rot); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return fecha(o, m, bev)
def bola(x, y, z, sx, sy, sz, m, n=14, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=max(6, n // 2) if LEVE else max(8, n * 3 // 4), ring_count=max(4, n // 3) if LEVE else max(5, n // 2), radius=1, location=(x, y, z), rotation=rot); o = bpy.context.object; o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return fecha(o, m)
def tubo(pts, raios, m, n=10, achata=1):
    # corpo torneado que segue os pontos, com as pontas arredondadas
    n = 6 if LEVE else n; vs = []; fs = []
    for p, r in zip(pts, raios): vs += [(p[0] + math.cos(2 * PI * i / n) * r, p[1] + math.sin(2 * PI * i / n) * r * achata, p[2]) for i in range(n)]
    for k in range(len(pts) - 1): fs += [(k * n + i, k * n + (i + 1) % n, k * n + n + (i + 1) % n, k * n + n + i)[::1 if pts[k + 1][2] > pts[k][2] else -1] for i in range(n)]
    cima = pts[-1][2] > pts[0][2]; fs += [tuple(range(n))[::-1 if cima else 1], tuple(range(len(vs) - n, len(vs)))[::1 if cima else -1]]
    me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], fs); o = bpy.data.objects.new('t', me); sc.collection.objects.link(o); return fecha(o, m)
def rodas(xs, ys, r):
    for s in (-1, 1):
        for y in ys:
            def disco(raio, larg, x, m, b, z=r):
                bpy.ops.mesh.primitive_cylinder_add(vertices=10 if LEVE else 16, radius=raio, depth=larg, location=(s * x, y, z), rotation=(0, PI / 2, 0)); return fecha(bpy.context.object, m, b)
            disco(r * 1.2, .06, xs - .055, 'escuro', 0, r + .02); disco(r, .2, xs - .06, 'pneu', .035); disco(r * .58, .03, xs + .045, 'aro', .012)
            if not LEVE: disco(r * .2, .03, xs + .065, 'cromo', .01)
def lataria(est, vidros):
    # casca do carro: cada estação é (y, meia largura, z da cintura, meia largura do teto, z do teto)
    b = bmesh.new(); l = []
    for y, w, zc, wt, zt in est:
        pts = [(w * .9, .2), (w, .42), (w * .97, zc), (wt, zt), (0, zt + .025)]; l.append([b.verts.new((x, y, z)) for x, z in pts] + [b.verts.new((-x, y, z)) for x, z in pts[-2::-1]])
    vid = []
    for k in range(len(l) - 1):
        for i in range(8):
            f = b.faces.new((l[k][i], l[k + 1][i], l[k + 1][i + 1], l[k][i + 1])); lado = i in (2, 5)
            if (k, 'lado') in vidros and lado or (k, 'teto') in vidros and i in (3, 4): vid.append((f, k, lado, i))
        b.faces.new((l[k][8], l[k + 1][8], l[k + 1][0], l[k][0]))
    b.faces.new(l[0]); b.faces.new(l[-1][::-1]); bmesh.ops.recalc_face_normals(b, faces=b.faces)
    for k in {v[1] for v in vid if not v[2]}: bmesh.ops.inset_region(b, faces=[v[0] for v in vid if v[1] == k and not v[2]], thickness=.045, depth=-.012)
    for v in vid:
        if v[2]: bmesh.ops.inset_region(b, faces=[v[0]], thickness=.035, depth=-.012)
    for v in vid: v[0].tag = True
    dentro = [f.index for f in b.faces if f.tag] if not b.faces.index_update() else []
    me = bpy.data.meshes.new('lata'); b.to_mesh(me); b.free(); o = bpy.data.objects.new('lata', me); sc.collection.objects.link(o); fecha(o, 'lata', .07); o.data.materials.append(M['vidro'])
    for i in dentro: o.data.polygons[i].material_index = 1 # só depois de fecha(), que zera os índices
    return o
if tipo == 'carro':
    lataria([(-1.36, .46, .56, .4, .62), (-1.26, .57, .64, .48, .7), (-.7, .62, .74, .52, .8), (-.55, .63, .76, .54, .84), (-.1, .63, .78, .47, 1.22), (-.04, .63, .78, .47, 1.23), (.42, .63, .79, .47, 1.23), (.5, .63, .79, .47, 1.23), (.94, .63, .8, .46, 1.21), (1.0, .62, .8, .46, 1.2), (1.22, .59, .8, .5, .92), (1.34, .5, .72, .44, .82)], {(3, 'teto'), (5, 'lado'), (7, 'lado'), (9, 'teto')})
    rodas(.6, (-.82, .8), .27)
    for s in (-1, 1):
        bola(s * .36, -1.31, .55, .13, .07, .1, 'luz'); bola(s * .4, 1.3, .6, .09, .06, .11, 're'); bola(s * .66, -.42, .82, .09, .05, .06, 'lata', 10); caixa(.02, .13, .035, s * .625, .3, .66, 'cromo', .008)
        if not LEVE: caixa(.012, .02, .42, s * .622, .46, .56, 'escuro', 0); caixa(.012, .02, .42, s * .622, -.12, .56, 'escuro', 0); caixa(.05, 1.0, .05, s * .61, 0, .26, 'escuro', .015)
    caixa(1.1, .12, .13, 0, -1.33, .34, 'cromo', .045); caixa(1.08, .12, .13, 0, 1.33, .36, 'cromo', .045); caixa(.42, .04, .1, 0, -1.36, .5, 'escuro', .02); caixa(.3, .03, .1, 0, 1.4, .37, 'letra', .01)
elif tipo == 'onibus':
    o = caixa(1.34, 4.5, 1.5, 0, 0, 1.03, 'lata', .13); caixa(1.37, 4.2, .2, 0, 0, .72, 'faixa', .02); caixa(1.36, 4.3, .06, 0, 0, .54, 'cromo', .01); rodas(.65, (-1.45, 1.4), .32)
    for s in (-1, 1):
        for i in range(6): caixa(.05, .56, .52, s * .66, -1.45 + i * .64 + (.12 if s < 0 else 0), 1.33, 'vidro', .05)
        bola(s * .48, -2.24, .56, .12, .06, .1, 'luz'); bola(s * .52, 2.24, .62, .08, .05, .13, 're'); caixa(.08, .08, .24, s * .77, -2.2, 1.35, 'escuro', .03); caixa(.12, .05, .04, s * .7, -2.2, 1.45, 'escuro', .01)
    caixa(1.12, .06, .62, 0, -2.235, 1.2, 'vidro', .06); caixa(.9, .05, .17, 0, -2.24, 1.64, 'escuro', .03); caixa(.66, .03, .07, 0, -2.27, 1.64, 'letra', .01); caixa(1.0, .05, .42, 0, 2.24, 1.32, 'vidro', .05)
    caixa(1.2, .12, .14, 0, -2.23, .36, 'cromo', .04); caixa(1.2, .12, .14, 0, 2.23, .36, 'cromo', .04); caixa(.8, 1.1, .16, 0, .3, 1.83, 'cromo', .06); caixa(.6, .5, .12, 0, -1.2, 1.81, 'cromo', .05)
    for y in (-1.95,): caixa(.05, .5, 1.12, .665, y + .05, .98, 'vidro', .04); caixa(.06, .03, 1.1, .675, y + .05, .98, 'cromo', .008)
else: # gente de 2 unidades de altura, cabeça grande para ser lida de longe
    F = tipo == 'mulher'
    for s in (-1, 1):
        tubo([(s * .125, 0, .78), (s * .125, .01, .45), (s * .125, .01, .14)], [.115 if not F else .095, .1 if not F else .08, .085 if not F else .065], 'pele' if F else 'calca'); bola(s * .125, -.06, .08, .095, .17, .085, 'sapato', 12)
        tubo([(s * .27, 0, 1.24), (s * .33, .0, 1.0), (s * .36, -.05, .82)], [.085, .07, .058], 'pele', 8); bola(s * .365, -.06, .77, .07, .07, .08, 'pele', 10)
        tubo([(s * .22, 0, 1.31), (s * .285, 0, 1.2), (s * .315, 0, 1.05)], [.09, .11, .105], 'roupa', 8)
    if F: tubo([(0, 0, .5), (0, 0, .56), (0, 0, .84), (0, 0, 1.0), (0, 0, 1.2), (0, 0, 1.33), (0, 0, 1.4)], [.34, .345, .24, .185, .23, .2, .09], 'roupa', 16, .78); tubo([(0, 0, .97), (0, 0, 1.04)], [.2, .198], 'letra', 16, .8)
    else: tubo([(0, 0, .7), (0, 0, .76), (0, 0, 1.0), (0, 0, 1.22), (0, 0, 1.34), (0, 0, 1.4)], [.21, .235, .235, .265, .21, .1], 'roupa', 16, .7); tubo([(0, 0, .66), (0, 0, .75)], [.2, .222], 'calca', 16, .7)
    tubo([(0, 0, 1.34), (0, 0, 1.48)], [.075, .075], 'pele', 8); bola(0, 0, 1.68, .245, .235, .26, 'pele', 18); bola(0, -.24, 1.65, .035, .035, .035, 'pele', 8)
    bola(0, .045, 1.745, .268, .25, .225, 'cabelo', 18)
    if F: bola(0, .13, 1.6, .25, .15, .3, 'cabelo', 16); bola(0, .1, 1.98, .1, .1, .09, 'cabelo', 10)
    else: bola(0, -.1, 1.87, .19, .14, .07, 'cabelo', 12)
    for s in (-1, 1): bola(s * .085, -.222, 1.69, .028, .02, .04, 'olho', 8); bola(s * .245, 0, 1.66, .035, .05, .06, 'pele', 8)
    if not LEVE: caixa(.09, .02, .022, 0, -.232, 1.575, 'boca', .008)
grava(f"{pasta}/v_{tipo}{'_b' if LEVE else ''}", ('lata',) if tipo in ('carro', 'onibus') else ('roupa', 'pele', 'calca'), 256 if LEVE else 512, 1.1)
