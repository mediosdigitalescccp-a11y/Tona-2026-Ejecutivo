/* Hallazgos estratégicos Toña 2026: lectura analítica de la pauta en Meta y Google.
   Se calculan con window.TA_DATA (activaciones) y window.T26 (campañas del año). */
window.HALLAZGOS = function () {
  const A = window.TA_DATA, T = window.T26;
  if (!A || !T) return null;
  const n0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const int = (v) => n0.format(Math.round(v));
  const pct = (v, d = 1) => (v * 100).toFixed(d) + '%';
  const usd = (v, d = 2) => '$' + v.toFixed(d);
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const rango = (a, b) => a.slice(5, 7) === b.slice(5, 7) ? `del ${+a.slice(8, 10)} al ${fd(b)}` : `del ${fd(a)} al ${fd(b)}`;
  const fd = (s) => +s.slice(8, 10) + ' ' + MES[+s.slice(5, 7) - 1];
  const camp = (id) => T.campanas.find((c) => c.id === id) || {};
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  /* Presencia */
  const fechas = [...new Set(T.diario.map((d) => d.fecha))].sort();
  const ini = fechas[0], fin = fechas[fechas.length - 1];
  const span = Math.round((new Date(fin) - new Date(ini)) / 864e5) + 1;
  const gaps = [];
  for (let i = 1; i < fechas.length; i++) { const g = Math.round((new Date(fechas[i]) - new Date(fechas[i - 1])) / 864e5) - 1; if (g >= 3) gaps.push([g, fechas[i - 1], fechas[i]]); }
  gaps.sort((a, b) => b[0] - a[0]);
  const meses = new Set(fechas.map((f) => f.slice(0, 7))).size;
  const nextDay = (s, k) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + k); return d.toISOString().slice(0, 10); };
  const gapTxt = gaps.slice(0, 2).map((g) => rango(nextDay(g[1], 1), nextDay(g[2], -1))).join(' y ');

  /* Plataformas */
  let mI = 0, mC = 0, gI = 0, gC = 0, gV = 0;
  T.campanas.forEach((c) => { if (c.meta) { mI += c.meta.imp; mC += c.meta.costo; } if (c.google && c.google.imp) { gI += c.google.imp; gC += c.google.costo; gV += c.google.views; } });
  const ytBest = T.campanas.filter((c) => c.google && c.google.imp).map((c) => ({ n: c.nombre, vtr: c.google.views / c.google.imp, cpv: c.google.costo / c.google.views })).sort((a, b) => b.vtr - a.vtr)[0];
  const pl = { FB: [0, 0], IG: [0, 0] };
  A.creativos.forEach((c) => { const p = /(^|_)IG(_|$)/i.test(c.anuncio) ? 'IG' : /(^|_)FB(_|$)/i.test(c.anuncio) ? 'FB' : null; if (p) { pl[p][0] += c.impresiones; pl[p][1] += c.interacciones; } });
  const erIG = pl.IG[1] / pl.IG[0], erFB = pl.FB[1] / pl.FB[0];

  /* Audiencias y ubicaciones (audiencia de las activaciones en Meta) */
  const ag = { genero: {}, edad: {}, region: {} };
  Object.values(A.audiencia).forEach((a) => Object.keys(ag).forEach((k) => (a[k] || []).forEach((r) => { if (/unknown/i.test(r[0])) return; const o = ag[k][r[0]] = ag[k][r[0]] || [0, 0]; o[0] += r[2]; o[1] += r[3]; })));
  const rows = (k) => { const e = Object.entries(ag[k]), t = e.reduce((s, x) => s + x[1][0], 0); return e.map(([n, x]) => ({ n, sh: x[0] / t, er: x[1] / x[0] })).sort((a, b) => b.sh - a.sh); };
  const ed = rows('edad'), ge = rows('genero'), rg = rows('region');
  const e25 = ed.find((x) => x.n === '25-34') || ed[0];
  const may = ed.filter((x) => ['45-54', '55-64', '65+'].includes(x.n));
  const erMay = may.length ? [Math.min(...may.map((x) => x.er)), Math.max(...may.map((x) => x.er))] : [0, 0];
  const fem = ge.find((x) => x.n === 'female') || { sh: 0, er: 0 }, mas = ge.find((x) => x.n === 'male') || { sh: 0, er: 0 };
  const nom = (s) => s.replace('Región Autónoma del Atlántico Norte', 'Caribe Norte').replace('Región Autónoma del Atlántico Sur', 'Caribe Sur');
  const mga = rg.find((x) => x.n === 'Managua') || { sh: 0, er: 0 };
  const rgSig = rg.filter((x) => x.sh >= 0.03 && x.n !== 'Managua');
  const altos = [...rgSig].sort((a, b) => b.er - a.er).slice(0, 3);
  const bajo = [...rgSig].filter((x) => x.sh >= 0.08).sort((a, b) => a.er - b.er)[0];

  /* Formatos: video vs estático con el mismo objetivo */
  const cm = {};
  A.diario.forEach((d) => { const o = cm[d.campana] = cm[d.campana] || { imp: 0, inter: 0, rep: 0, com: 0 }; o.imp += d.impresiones; o.inter += d.interacciones; o.rep += d.reproducciones; o.com += d.comentarios; });
  const F = {};
  Object.entries(cm).forEach(([k, o]) => { const t = (/_ENG_/.test(k) ? 'eng' : 'rch') + (o.rep / o.imp > 0.25 ? 'V' : 'S'); const g = F[t] = F[t] || { imp: 0, inter: 0, com: 0 }; g.imp += o.imp; g.inter += o.inter; g.com += o.com; });
  const er = (g) => g ? g.inter / g.imp : 0, cpm = (g) => g ? g.com / g.imp * 1000 : 0;
  const recaps = Object.entries(cm).filter(([k, o]) => /RECAP/i.test(k) && o.rep / o.imp > 0.25).map(([, o]) => o.inter / o.imp);

  /* Días de la semana */
  const W = Array.from({ length: 7 }, () => ({ imp: 0, inter: 0, costo: 0 }));
  T.diario.forEach((d) => { const w = W[new Date(d.fecha + 'T12:00').getDay()]; w.imp += d.imp; w.inter += d.inter; w.costo += d.costo; });
  const tInt = W.reduce((s, w) => s + w.inter, 0);
  const finde = (W[4].inter + W[5].inter + W[6].inter) / tInt;
  const erD = W.map((w, i) => ({ i, er: w.inter / w.imp, cpm: w.costo / w.imp * 1000 }));
  const mejores = [4, 5, 6].map((i) => erD[i].er), bajos = [...erD].sort((a, b) => a.er - b.er).slice(0, 2);
  const cpmR = [Math.min(...erD.map((x) => x.cpm)), Math.max(...erD.map((x) => x.cpm))];

  /* Momentos de consumo por mes */
  const M = {};
  T.diario.forEach((d) => { const m = d.fecha.slice(0, 7); M[m] = (M[m] || 0) + d.imp; });
  const tImp = Object.values(M).reduce((s, v) => s + v, 0);
  const topM = Object.entries(M).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topSh = topM.reduce((s, x) => s + x[1], 0) / tImp;
  const mOrden = topM.map((x) => x[0]).sort().map((m) => MESL[+m.slice(5, 7) - 1]);
  const listaM = mOrden.slice(0, -1).join(', ') + ' y ' + mOrden[mOrden.length - 1];

  /* Eventos */
  const mu = camp('mundial'), cel = camp('celebremos'), lata = camp('lata'), act = camp('activaciones'), hip = camp('hipica');
  const muPeak = T.diario.filter((d) => d.camp === 'mundial' && d.canal === 'Meta').sort((a, b) => b.inter - a.inter).slice(0, 4).map((d) => d.fecha).sort();
  const cpmM = (c) => c.meta ? c.meta.costo / c.meta.imp * 1000 : 0;

  /* Reconocimiento */
  const lataPk = (lata.meta && lata.meta.alc_mes || []).slice().sort((a, b) => b[1] - a[1])[0];
  const celSem = cel.meta ? Math.max(1, Math.round((new Date(cel.meta.hasta) - new Date(cel.meta.desde)) / 864e5 / 7)) : 1;

  /* Engagement por campaña */
  const erC = T.campanas.filter((c) => c.meta).map((c) => ({ n: c.nombre, er: c.meta.inter / c.meta.imp })).sort((a, b) => b.er - a.er);

  /* Audiencias: jóvenes y mayores de 45 */
  const tAud = ed.reduce((x, e) => x + e.sh, 0);
  const eAll = Object.values(ag.edad).reduce((x, v) => [x[0] + v[0], x[1] + v[1]], [0, 0]);
  const jov = ['18-24', '25-34'].map((k) => ag.edad[k] || [0, 0]).reduce((x, v) => [x[0] + v[0], x[1] + v[1]], [0, 0]);
  const m45 = ['45-54', '55-64', '65+'].map((k) => ag.edad[k] || [0, 0]).reduce((x, v) => [x[0] + v[0], x[1] + v[1]], [0, 0]);
  const shJov = jov[0] / eAll[0], erM45 = m45[1] / m45[0], erProm = eAll[1] / eAll[0];
  const mult = er(F.engV) / er(F.engS);

  const C = { v: '#0b7a3a', r: '#c8102e', o: '#c98a00', t: '#13808f', m: '#7a4fb8', n: '#e0621f', a: '#1a4fa8' };
  // [título, color, hallazgo, oportunidad, cifra clave, etiqueta de la cifra]
  return [
    ['Presencia AON', C.v,
      `Pauta en <b>${fechas.length}</b> de ${span} días y <b>${meses}</b> meses consecutivos, sosteniendo la marca mientras se activaban Destapa la Lata, el Mundial, la Hípica y Toña Sabor.`,
      'Mantener la base AON de Toña e integrar sobre ella la activación de otros productos del portafolio.',
      pct(fechas.length / span, 0), 'de continuidad en el año'],
    ['Reconocimiento', C.r,
      `${cel.nombre} construyó la mayor cobertura del año, con <b>${int(cel.google.alc)}</b> usuarios únicos promedio por etapa en YouTube.`,
      'Medir recordación con un estudio de brand lift en la campaña principal de 2027.',
      int(cel.meta.alc), 'usuarios alcanzados en Meta'],
    ['Plataformas', C.a,
      `Meta entregó el <b>${pct(mI / (mI + gI), 0)}</b> de las impresiones con CPM de <b>${usd(mC / mI * 1000)}</b>. Instagram logra <b>${pct(erIG)}</b> de interacción frente a <b>${pct(erFB)}</b> en Facebook.`,
      'Meta para cobertura, Instagram para conversación y YouTube para la historia de marca en video.',
      pct(mI / (mI + gI), 0), 'de las impresiones en Meta'],
    ['Audiencias', C.m,
      `Los usuarios de 18 a 34 años concentran el <b>${pct(shJov)}</b> de las impresiones del año. Los mayores de 45 interactúan <b>${pct(erM45)}</b> con los posts, frente a <b>${pct(erProm)}</b> del promedio.`,
      'Mantener a los jóvenes como núcleo de cobertura y crear contenido de post para mayores de 45 años.',
      pct(shJov), 'de impresiones de 18 a 34 años'],
    ['Formato ganador', C.n,
      `Con el mismo objetivo, el video logra <b>${pct(er(F.engV))}</b> de interacción frente a <b>${pct(er(F.engS))}</b> de los estáticos. Los estáticos y dinámicas aportan <b>${(cpm(F.engS) / cpm(F.engV)).toFixed(1)}</b> veces más comentarios por cada mil impresiones.`,
      'Mantener el video como formato principal de las piezas de interacción en 2027.',
      mult.toFixed(1) + 'x', 'más interacción con video'],
    ['Innovación por temporada', C.o,
      `A lo largo de 2026 la pauta acompañó cada temporada con el Mundial, la Hípica, los conciertos, los Astro Awards, el Día de la Cerveza y Toña Sabor. Los recaps alcanzan hasta <b>${pct(Math.max(...recaps), 0)}</b> de interacción.`,
      'Reservar siempre un presupuesto para eventos y publicar cada recap dentro de las 24 horas siguientes.',
      pct(Math.max(...recaps), 0), 'de interacción en recaps'],
  ];
};
