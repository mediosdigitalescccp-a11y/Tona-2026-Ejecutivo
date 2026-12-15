"""Genera datos.js desde "Data Toña 2026 - Activaciones" (Data_Activaciones_FB_Ads!A1:CF).
Cada campaña del dashboard es una campaña o un conjunto de anuncios de Meta, con su alcance, frecuencia y CPM reales (tabla Q:T de la hoja)."""
import json, sys, re, os, collections
raw = json.load(open(sys.argv[1]))['values']
out = sys.argv[2]
f = lambda x: float(str(x).replace(',', '')) if x not in (None, '') else 0.0
G = lambda r, i: r[i].strip() if len(r) > i and r[i] else ''

# (grupo, nombre, patrón de campaña, patrón de conjunto, clave en la tabla de alcance)
U = [
    ('conciertos', 'Concierto Romeo Santos y Prince Royce', r'BOOST_CONTENIDO_MAY', None, 'CCN_TOÑA_BOOST_CONCIERTOS'),
    ('astro', 'Astro Awards · Premio', r'^CCN_TOÑA_RCH_ASTRO-AWARDS', None, 'CCN_TOÑA_RCH_ASTRO-AWARDS_JUNIO_2026'),
    ('astro', 'Astro Awards · Boost', r'BOOST_ASTRO', None, 'CCN_TOÑA_RCH_BOOST_ASTRO-AWARDS_JUNIO_2026'),
    ('cerveza', 'Día de la Cerveza', r'CERVEZA', None, 'CCN_TOÑA_RCH_DIA_DE_LA_CERVEZA_AGO_2026'),
    ('sabor', 'Toña Sabor · Granada', r'RCH_TOÑA_SABOR_GRANADA', None, 'CCN_TOÑA_RCH_TOÑA_SABOR_GRANADA'),
    ('sabor', 'Toña Sabor · Recap Granada', None, r'ENG_TOÑA_SABOR_GRANADA_INTERESES', 'CCN_TOÑA_ENG_TOÑA_SABOR_GRANADA_INTERESES'),
    ('conciertos', 'Dinámica concierto Romeo Santos y Prince Royce', None, r'ROMEO_SANTOS', 'CCN_TOÑA_ENG_ROMEO_SANTOS_INTERESES'),
    ('boost', 'Boost de contenido · Agosto', None, r'EXPECTATIVA_LATAS', 'CCN_TOÑA_ENG_EXPECTATIVA_LATAS_INTERESES'),
    ('conciertos', 'Recap concierto Romeo Santos y Prince Royce', None, r'RECAP_CONCIERTO', 'CCN_TOÑA_ENG_TOÑA_RECAP_CONCIERTO_INTERESES'),
    ('boost', 'Boost de contenido · Septiembre', None, r'VID_EXPECTATIVA', 'CCN_TOÑA_ENG_VID_EXPECTATIVA'),
    ('sabor', 'Toña Sabor · Masaya', r'RCH_TOÑA_SABOR_MASAYA', None, 'CCN_TOÑA_RCH_TOÑA_SABOR_MASAYA'),
    ('conciertos', 'Concierto Ozuna', r'OZUNA', None, 'CCN_TOÑA_RCH_TOÑA_OZUNA_SEPTIEMBRE'),
    ('sabor', 'Toña Sabor · Recap Masaya', None, r'RECAP_TS_MASAYA', 'CCN_TOÑA_ENG_RECAP_TS_MASAYA'),
    ('boost', 'Boost de contenido · Octubre', None, r'CONTENIDO_LATAS', 'CCN_ENG_TOÑA_CONTENIDO_LATAS'),
    ('boost', 'Boost de contenido · Dinámica octubre', None, r'BOOST_DINÁMICA', 'CCN_ENG_TOÑA_BOOST_DINÁMICA'),
    ('conciertos', 'Recap concierto Beéle', None, r'RECAP_BEELE', 'CCN_ENG_TOÑA_CONTENIDO_RECAP_BEELE'),
    ('sabor', 'Toña Sabor · León', r'RCH_TOÑA_SABOR_LEÓN', None, 'CCN_TOÑA_RCH_TOÑA_SABOR_LEÓN_NOV_2026'),
    ('sabor', 'Toña Sabor · Contenido León', None, r'ENG_TS_LEON', 'CCN_TOÑA_ENG_TS_LEON_NOV_2026'),
    ('sabor', 'Toña Sabor · Estelí', r'RCH_TOÑA_SABOR_ESTEL', None, 'CCN_TOÑA_RCH_TOÑA_SABOR_ESTELÍ_DIC_2026'),
    ('boost', 'Boost de contenido · Noviembre', None, r'ENG_CONTENIDO_(FB|IG)$', 'CCN_TOÑA_ENG_CONTENIDO_FB y CCN_TOÑA_ENG_CONTENIDO_IG'),
]
def unidad(c, a):
    for gr, nom, pc, pa, k in U:
        if (pc is None or re.search(pc, c)) and (pa is None or re.search(pa, a)): return k
    raise SystemExit('Sin campaña del dashboard para: %s | %s' % (c, a))
OBJ = lambda c: 'Alcance' if '_RCH_' in c else 'Interacción' if '_ENG_' in c else '—'  # campaña + conjunto de anuncios

# Alcance, frecuencia y CPM reales por campaña o conjunto (tabla Q:T)
ALC = {G(r, 16): (f(G(r, 17)), f(G(r, 18)), f(G(r, 19))) for r in raw[1:] if G(r, 16) and G(r, 17)}
diario, cre, aud, camp_of = collections.OrderedDict(), collections.OrderedDict(), {}, {}
for r in raw[1:]:
    if G(r, 1) and G(r, 2):
        k = unidad(r[2], G(r, 3)); camp_of.setdefault(k, r[2] + ' ' + G(r, 3))
        o = diario.setdefault((r[1], k), {'fecha': r[1], 'campana': k, 'alcance': 0, 'impresiones': 0, 'interacciones': 0, 'clics': 0, 'comentarios': 0, 'costo': 0, 'reproducciones': 0, 'reacciones': 0, 'thruplay': 0})
        o['alcance'] = max(o['alcance'], f(G(r, 4)))
        for n, i in (('impresiones', 5), ('interacciones', 6), ('clics', 8), ('comentarios', 9), ('costo', 11), ('reproducciones', 12), ('reacciones', 13), ('thruplay', 14)): o[n] += f(G(r, i))
    if G(r, 23) and G(r, 24):
        k = unidad(r[24], G(r, 25)); ad = G(r, 26)
        o = cre.setdefault((k, ad), {'campana': k, 'anuncio': ad, 'old': r[24], 'impresiones': 0, 'interacciones': 0, 'comentarios': 0, 'desde': r[23], 'hasta': r[23]})
        o['impresiones'] += f(G(r, 29)); o['interacciones'] += f(G(r, 30)); o['comentarios'] += f(G(r, 32))
        o['desde'] = min(o['desde'], r[23]); o['hasta'] = max(o['hasta'], r[23])
    for dim, i in (('genero', 38), ('edad', 48), ('region', 58)):
        if G(r, i) and G(r, i + 1):
            k = unidad(r[i + 1], G(r, i + 2)); seg = re.sub(r' Department$', '', r[i].strip())
            v = aud.setdefault(k, {'genero': {}, 'edad': {}, 'region': {}})[dim].setdefault(seg, [0, 0, 0, 0])
            for j in range(4): v[j] += f(G(r, i + 4 + j))
diario = sorted(diario.values(), key=lambda d: (d['fecha'], d['campana']))
cl = []
for gr, nom, pc, pa, k in U:
    ds = [d for d in diario if d['campana'] == k]
    if not ds: continue
    a, fr, cpm = ALC[k]
    for d in ds: d['grupo'] = gr
    cl.append({'id': k, 'grupo': gr, 'nombre': nom, 'objetivo': OBJ(camp_of[k]), 'desde': ds[0]['fecha'], 'hasta': ds[-1]['fecha'], 'dias': len({d['fecha'] for d in ds}), 'alcance': a, 'frecuencia': fr, 'cpm': cpm})
cl.sort(key=lambda o: o['desde'])
# Imagen de cada creativo fijada por campaña de Meta y anuncio (nunca solo por nombre)
IMG = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'imagenes.json')))
for o in cre.values(): o['img'] = IMG.get(o.pop('old') + '|' + o['anuncio'], '')
A = {c: {k: sorted(([n] + v for n, v in d.items()), key=lambda x: -x[1]) for k, d in a.items()} for c, a in aud.items()}
data = {'actualizado': max(d['fecha'] for d in diario), 'corte': max(d['fecha'] for d in diario), 'campanas': cl, 'diario': diario, 'creativos': list(cre.values()), 'audiencia': A}
open(out, 'w').write('window.TA_DATA = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
for o in cl: print(o['grupo'], o['nombre'], o['desde'], o['hasta'], o['dias'], int(o['alcance']), o['frecuencia'], o['cpm'])
print(len(diario), 'filas diarias,', len(cre), 'creativos,', sum(1 for o in cre.values() if not o['img']), 'sin imagen')
