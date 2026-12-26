# o que casas.py e vida.py têm em comum: a tinta de miniatura, juntar as peças, gravar a textura e exportar para lerMalha (maquetes.js)
import bpy, math, json, base64, array
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; obs = []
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
def grava(arq, partes, TX, suave=.7):
    # partes: nomes de material que viram malhas separadas (para o jogo pintar), na ordem; o resto vai numa última malha
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in obs: o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.shade_smooth_by_angle(angle=suave)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.002, area_weight=.3); bpy.ops.uv.pack_islands(margin=.0015); bpy.ops.object.mode_set(mode='OBJECT')
    print('triangulos', sum(len(p.vertices) - 2 for p in o.data.polygons))
    me = o.data; me.calc_loop_triangles(); nomes = [m.name for m in me.materials]; uv = me.uv_layers.active.data
    def parte(sel):
        mp, V, I = {}, [], []
        for t in me.loop_triangles:
            if not sel(nomes[t.material_index]): continue
            for l, k in zip(t.loops, t.split_normals):
                c = me.vertices[me.loops[l].vertex_index].co; u = uv[l].uv; q = (round(c.x * 3276.7), round(c.z * 3276.7), round(-c.y * 3276.7), round(k[0] * 127), round(k[2] * 127), round(-k[1] * 127), round(min(1, max(0, u.x)) * 65535), round((1 - min(1, max(0, u.y))) * 65535))
                if q not in mp: mp[q] = len(V); V.append(q)
                I.append(mp[q])
        f = lambda tp, l: base64.b64encode(array.array(tp, l).tobytes()).decode(); assert len(V) < 65536
        print(arq, len(I) // 3); return dict(p=f('h', [w for v in V for w in (*v[:3], 0)]), n=f('b', [w for v in V for w in (*v[3:6], 0)]), u=f('H', [w for v in V for w in v[6:]]), i=f('H', I))
    json.dump([parte(lambda n, k=k: n == k) for k in partes] + [parte(lambda n: n not in partes)], open(arq + '.json', 'w'))
    img = bpy.data.images.new('tex', TX, TX)
    for m in o.data.materials: t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.device = 'CPU'; sc.view_settings.view_transform = 'Standard'; sc.world = bpy.data.worlds.new('w')
    bpy.ops.object.bake(type='EMIT', margin=4)
    img.filepath_raw = arq + '.png'; img.file_format = 'PNG'; img.save()
