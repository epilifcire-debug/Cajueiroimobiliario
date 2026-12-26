# casinhas do jogo: python casas.py pasta sobrado|terrea alta|leve
import bpy, sys, math, random
from mathutils import Vector, Matrix
pasta, tipo, nivel = sys.argv[1:4]; ALTO = tipo == 'sobrado'; LEVE = nivel == 'leve'; random.seed(4); PI = math.pi
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
hx = lambda h: tuple(((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16) / 3294 for i in (1, 3, 5)) + (1,)
def material(nome, c, mancha=.25, fio=.5, veio=None, sujo=True):
    # tinta de miniatura: cor com manchas, sombra nos cantos, quina gasta e encardido perto do chao
    m = bpy.data.materials.new(nome); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; n.clear(); N = lambda t: n.new('ShaderNode' + t)
    geo = N('NewGeometry'); ns = N('TexNoise'); ns.inputs['Scale'].default_value = 2.2; ns.inputs['Detail'].default_value = 8; ns.inputs['Roughness'].default_value = .65; l.new(geo.outputs['Position'], ns.inputs['Vector'])
    def mix(modo, f, a, b):
        x = N('MixRGB'); x.blend_type = modo
        for i, v in enumerate((f, a, b)):
            if hasattr(v, 'node'): l.new(v, x.inputs[i])
            else: x.inputs[i].default_value = v
        return x.outputs[0]
    def rampa(v, a, b, ca=(0, 0, 0, 1), cb=(1, 1, 1, 1)):
        r = N('ValToRGB'); r.color_ramp.elements[0].position = a; r.color_ramp.elements[1].position = b; r.color_ramp.elements[0].color = ca; r.color_ramp.elements[1].color = cb; l.new(v, r.inputs[0]); return r.outputs[0]
    base = mix('MIX', rampa(ns.outputs['Fac'], .35, .68), tuple(v * (1 - mancha) for v in c[:3]) + (1,), tuple(min(1, v * (1 + mancha * .6)) for v in c[:3]) + (1,))
    info = N('ObjectInfo')
    if veio:
        w = N('TexWave'); w.inputs['Scale'].default_value = veio; w.inputs['Distortion'].default_value = 6; w.inputs['Detail'].default_value = 3; l.new(geo.outputs['Position'], w.inputs['Vector']); base = mix('MULTIPLY', .45, base, w.outputs['Color'])
    b = N('Bevel'); b.samples = 6; b.inputs['Radius'].default_value = .05; d = N('VectorMath'); d.operation = 'DOT_PRODUCT'; l.new(b.outputs[0], d.inputs[0]); l.new(geo.outputs['True Normal'], d.inputs[1])
    base = mix('MIX', mix('MULTIPLY', 1, rampa(d.outputs['Value'], .8, .97, (fio,) * 3 + (1,), (0, 0, 0, 1)), rampa(ns.outputs['Fac'], .3, .55)), base, tuple(min(1, v * .45 + .5) for v in c[:3]) + (1,))
    ao = N('AmbientOcclusion'); ao.samples = 16; ao.inputs['Distance'].default_value = .55; base = mix('MULTIPLY', .95, base, rampa(ao.outputs['AO'], .15, .95, (.3, .2, .17, 1)))
    if sujo:
        s = N('SeparateXYZ'); l.new(geo.outputs['Position'], s.inputs[0]); ma = N('MapRange'); ma.inputs[1].default_value = 0; ma.inputs[2].default_value = 1.1; ma.inputs[3].default_value = .75; ma.inputs[4].default_value = 0; l.new(s.outputs[2], ma.inputs[0]); base = mix('MULTIPLY', ma.outputs[0], base, (.5, .4, .3, 1))
    e = N('Emission'); o = N('OutputMaterial'); l.new(base, e.inputs[0]); l.new(e.outputs[0], o.inputs[0]); return m
M = dict(par=material('par', hx('#F4F4F4'), .1, .3), cal=material('cal', hx('#F6EBD3'), .1, .3), fol=material('fol', hx('#EDEDED'), .16, .3, 5), vid=material('vid', hx('#A9CFDE'), .2, 0), mad=material('mad', hx('#7A4A2A'), .25, .5, 6), fer=material('fer', hx('#26282B'), .2, .5), ped=material('ped', hx('#A99A84'), .3, .5), **{f't{i}': material(f't{i}', hx(c), .3, .45, None, False) for i, c in enumerate(['#E8854F', '#DB7340', '#F09A62', '#CC6539'])})
obs = []
def fecha(o, m, bev=0, seg=2, liso=True):
    o.data.materials.clear(); o.data.materials.append(M[m])
    if bev >= .03 and not LEVE: x = o.modifiers.new('b', 'BEVEL'); x.width = bev; x.segments = 1; x.limit_method = 'ANGLE'
    obs.append(o); return o
def caixa(w, d, h, x, y, z, m, bev=.03, rot=(0, 0, 0), torto=.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + h / 2), rotation=rot); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if torto:
        for v in o.data.vertices: v.co += Vector([random.uniform(-torto, torto) for _ in range(3)])
    if m in ('cal', 'fol', 'fer', 'mad') and y < 0 and d < .8 and not any(rot[:2]):
        import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[f for f in b.faces if f.normal.y > .9], context='FACES'); b.to_mesh(o.data); b.free()
    return fecha(o, m, bev)
QA = 4 if LEVE else 7
def arco(w, h, d, x, y, z, m, bev=.02, fora=1):
    r = w / 2; pts = [(-r, 0), (r, 0), (r, h - r * .7)] + [(math.cos(a) * r, h - r * .7 + math.sin(a) * r * .7) for a in [PI * i / QA for i in range(1, QA)]] + [(-r, h - r * .7)]
    me = bpy.data.meshes.new('a'); n = len(pts); me.from_pydata([(px, -d / 2, pz) for px, pz in pts] + [(px, d / 2, pz) for px, pz in pts], [], [tuple(range(n))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]); me.validate()
    o = bpy.data.objects.new('a', me); sc.collection.objects.link(o); o.location = (x, y, z); bpy.context.view_layer.objects.active = o; return fecha(o, m, bev)
W, D, H = 3.45, 3.8, 4.3 if ALTO else 2.7; F = -D / 2 # frente em -Y
caixa(W + .16, D + .16, .3, 0, 0, 0, 'ped', .05, torto=.015); caixa(W, D, H, 0, 0, .05, 'par', .06)
for sx in (-1, 1): caixa(.26, .1, H - .3, sx * (W / 2 - .12), F - .02, .3, 'cal', .03)
if ALTO: caixa(W + .1, .14, .16, 0, F - .02, 2.18, 'cal', .04)
for i, (e, y) in enumerate([(.1, H - .28), (.24, H - .14), (.36, H)]): caixa(W + e, D + e, .15, 0, 0, y, 'cal', .045)
def abertura(x, z, w, h, porta=False, aberta=.0):
    arco(w + .24, h + .14, .12, x, F - .03, z - (0 if porta else .06), 'cal', .03); arco(w, h, .06, x, F - .1, z, 'vid', .01)
    if porta:
        for s in (-1, 1): arco(w * .94, h * .96, .07, x, F - .12, z, 'fol', .02) if s < 0 else None
        caixa(.03, .05, h * .9, x, F - .165, z, 'mad', .008)
        for s in (-1, 1):
            for k in range(0 if LEVE else 3): caixa(w * .3, .05, h * .2, x + s * w * .23, F - .165, z + .12 + k * h * .28, 'fol', .025)
        caixa(.06, .08, .06, x + .1, F - .2, z + h * .45, 'fer', .02); return
    for k in ((0,) if LEVE else (-1, 0, 1)): caixa(.03 if k else .05, .05, h * .9, x + k * w * .27, F - .145, z, 'cal', .008)
    for k in ((.5,) if LEVE else (.3, .62)): caixa(w * .92, .05, .035, x, F - .145, z + h * k, 'cal', .008)
    for s in (-1, 1): # folhas de madeira abertas, com ripas
        ang = s * -.32; cx = x + s * (w * .5 + w * .27); 
        caixa(w * .5, .07, h * .9, cx, F - .17, z, 'fol', .02, (0, 0, ang))
        for k in range(0 if LEVE else 5): caixa(w * .36, .05, h * .07, cx + math.sin(ang) * .05, F - .215, z + h * (.09 + k * .16), 'fol', .012, (.35, 0, ang))
abertura(0, .3, .9, 1.62, True)
for x in (-1.12, 1.12): abertura(x, .78, .46, 1.05)
for x in (-1.08, 0, 1.08) if ALTO else (): abertura(x, 2.52, .5, 1.22)
caixa(1.25, .4, .16, 0, F - .22, 0, 'ped', .04, torto=.012); caixa(1.0, .22, .28, 0, F - .14, 0, 'ped', .04, torto=.012)
# sacada de ferro
if ALTO:
    caixa(2.95, .62, .13, 0, F - .33, 2.3, 'cal', .04)
    for x in (-1.2, -.4, .4, 1.2): caixa(.12, .5, .16, x, F - .26, 2.14, 'cal', .04)
    for z in (2.5, 3.02): caixa(2.9, .05, .05, 0, F - .6, z, 'fer', .015)
    for s in (-1, 1): caixa(.05, .6, .05, s * 1.43, F - .32, 3.02, 'fer', .015)
    for i in range(5 if LEVE else 15): caixa(.04, .04, .6, -1.43 + i * 2.86 / (4 if LEVE else 14), F - .6, 2.43, 'fer', .0)
    for s in (-1, 1):
        for i in range(1 if LEVE else 2): caixa(.04, .04, .6, s * 1.43, F - .15 - i * .15, 2.43, 'fer', .0)
# janelas de tras e lampião
for x in (-.9, .9):
    for z in (.9, 2.6) if ALTO else (.9,): caixa(.74, .1, 1.1, x, -F + .02, z, 'cal', .03); caixa(.54, .1, .9, x, -F + .05, z + .1, 'fol', .02)
caixa(.05, .3, .05, 1.52, F - .15, 1.75, 'fer', .01); caixa(.15, .15, .24, 1.52, F - .3, 1.52, 'fer', .03)
# telhado: telha por telha, cada uma um pouco fora do lugar
zt, alt, b = H + .15, 1.15, .32; me = bpy.data.meshes.new('oit'); L = D / 2 + b; X = W / 2 + .12
me.from_pydata([(-X, -L, zt), (X, -L, zt), (X, L, zt), (-X, L, zt), (-X, 0, zt + alt), (X, 0, zt + alt)], [], [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]); o = bpy.data.objects.new('oit', me); sc.collection.objects.link(o); fecha(o, 'par')
inc = math.atan2(alt, L); comp = math.hypot(alt, L); NC, NF = (8, 1) if LEVE else (10, 5); passo = (2 * X + .1) / NC; tc = comp / NF * (1.02 if LEVE else 1.25)
def telha(x, u, s, r0, cima):
    seg = 3 if LEVE else 4; vs = []; fs = []
    for j, (t, k) in enumerate([(0, 1.0), (1, .82)]):
        for e in (0, 1):
            for i in range(seg + 1): a = PI * i / seg; q = r0 * k - e * .035; vs.append((math.cos(a) * q, t * tc, (math.sin(a) * q * .85)))
    n = seg + 1
    for i in range(seg): fs += [(i, i + 1, 2 * n + i + 1, 2 * n + i)[::-1], (i + 1, i, n + i, n + i + 1)[::-1]]
    me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], fs); me.validate(); o = bpy.data.objects.new('t', me); sc.collection.objects.link(o)
    R = Matrix.Rotation(0 if s < 0 else PI, 4, 'Z') @ Matrix.Rotation(inc, 4, 'X') @ Matrix.Rotation(random.uniform(-.035, .035), 4, 'Z'); y = -L - .06 + u * math.cos(inc); z = zt + u * math.sin(inc) + .05 + cima
    o.matrix_world = Matrix.Translation(((x, y, z) if s < 0 else (-x, -y, z))) @ R; fecha(o, random.choice(['t0', 't0', 't1', 't2', 't2', 't3'])); return o
for s in (-1, 1):
    for f in range(NF):
        for c in range(NC): telha(-X - .05 + passo * (c + .5), f * comp / NF + random.uniform(-.03, .03), s, passo * .56, f * .012 + random.uniform(0, .015))
NU = 1 if LEVE else 7
for i in range(NU): # cumeeira
    bpy.ops.mesh.primitive_cylinder_add(vertices=6 if LEVE else 8, radius=.2, depth=2 * X + .1 if LEVE else .62, location=(0 if LEVE else -X + .15 + i * (2 * X - .3) / 6, 0, zt + alt + .1 + (i % 2) * .02), rotation=(0, PI / 2 + random.uniform(-.04, .04), 0)); fecha(bpy.context.object, random.choice(['t0', 't1', 't2']), .03)
# junta tudo, abre a malha e pinta a textura
bpy.ops.object.select_all(action='DESELECT')
for o in obs: o.select_set(True); bpy.context.view_layer.objects.active = o
bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.shade_smooth_by_angle(angle=.7)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.002, area_weight=.3); bpy.ops.uv.pack_islands(margin=.0015); bpy.ops.object.mode_set(mode='OBJECT')
print('triangulos', sum(len(p.vertices) - 2 for p in o.data.polygons))
me = o.data; me.calc_loop_triangles(); nomes = [m.name for m in me.materials]; uv = me.uv_layers.active.data
import json, base64, array
def parte(sel):
    mp, V, I = {}, [], []
    for t in me.loop_triangles:
        if not sel(nomes[t.material_index]): continue
        for l, k in zip(t.loops, t.split_normals):
            c = me.vertices[me.loops[l].vertex_index].co; u = uv[l].uv; q = (round(c.x * 3276.7), round(c.z * 3276.7), round(-c.y * 3276.7), round(k[0] * 127), round(k[2] * 127), round(-k[1] * 127), round(min(1, max(0, u.x)) * 65535), round((1 - min(1, max(0, u.y))) * 65535))
            if q not in mp: mp[q] = len(V); V.append(q)
            I.append(mp[q])
    f = lambda tp, l: base64.b64encode(array.array(tp, l).tobytes()).decode(); assert len(V) < 65536
    print(nivel, len(I) // 3); return dict(p=f('h', [w for v in V for w in (*v[:3], 0)]), n=f('b', [w for v in V for w in (*v[3:6], 0)]), u=f('H', [w for v in V for w in v[6:]]), i=f('H', I))
json.dump([parte(lambda n: n == 'par'), parte(lambda n: n == 'fol'), parte(lambda n: n not in ('par', 'fol'))], open(f"{pasta}/casa_{tipo}{'_b' if LEVE else ''}.json", 'w'))
TX = 512 if LEVE else 1024; img = bpy.data.images.new('tex', TX, TX)
for m in o.data.materials: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t
sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.device = 'CPU'; sc.view_settings.view_transform = 'Standard'; sc.world = bpy.data.worlds.new('w')
bpy.ops.object.bake(type='EMIT', margin=4)
img.filepath_raw = f"{pasta}/casa_{tipo}{'_b' if LEVE else ''}.png"; img.file_format = 'PNG'; img.save()
