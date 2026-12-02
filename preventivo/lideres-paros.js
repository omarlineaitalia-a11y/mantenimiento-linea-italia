/* Mantenimiento Preventivo · LÍDERES DE ÁREA tomados de Control de Paros (Ing. Omar, 02-dic-2026)
 * Daniel, Luis Hernández, Guadalupe Tovar y Juan Manuel Díaz ya están como usuarios en Paros. Al entrar un administrador
 * (Ing. Omar / quien da accesos) se buscan en el personal de Paros y se dan de alta aquí como LÍDER DE ÁREA:
 *   - solo ven la ventana ⭐ Líderes (liberan los preventivos de máquinas tipo A con estrellas);
 *   - entran con su nómina y la contraseña 000000; la app les pide crear la suya.
 * Sin duplicar: si la nómina ya existe en Preventivo no se toca. Si un nombre empata con 0 o con varias personas (ej. "Daniel"),
 * no se agrega y se avisa para darlo de alta a mano en Configuración → Personal → ＋ Agregar persona. */
(function () {
  'use strict';
  const BUSCAR = [['DANIEL'], ['LUIS', 'HERNANDEZ'], ['GUADALUPE', 'TOVAR'], ['JUAN', 'MANUEL', 'DIAZ']];
  const nrm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  let hecho = false;
  async function correr() {
    if (hecho || typeof otorga !== 'function' || !S || !S.nom || !otorga() || typeof firebase === 'undefined' || !Object.keys(S.pers || {}).length) return;
    hecho = true;
    let P = {}; try { const d = await firebase.firestore().doc('apps/paros/config/personal').get(); P = (d.exists && (d.data() || {}).p) || {}; } catch (e) { hecho = false; return; }
    const tecnicosPM = new Set(Object.values(S.pers).map(p => nrm(p.n)));
    const altas = {}, ok = [], dudas = [];
    for (const pal of BUSCAR) {
      const cand = Object.entries(P).filter(([k, p]) => { const n = nrm(p.n); return p.a !== false && pal.every(w => n.split(' ').includes(w)) && !['mtto', 'admin', 'general'].includes(p.r) && !(p.dep === 'mtto'); });
      const etiqueta = pal.join(' ');
      if (cand.length !== 1) { dudas.push(etiqueta + (cand.length ? ' (' + cand.length + ' coincidencias: ' + cand.map(([k, p]) => p.n + ' ' + k).join(', ') + ')' : ' (no se encontró en Paros)')); continue; }
      const [k, p] = cand[0];
      if (S.pers[k]) { ok.push(p.n + ' (ya estaba)'); continue; }
      altas[k] = { n: nrm(p.n), r: 'usuario', a: true, puesto: 'Líder de área', pant: [5], tec: '', desde: 'Control de Paros', alta: new Date().toISOString() };
      ok.push(p.n + ' · ' + k);
    }
    if (Object.keys(altas).length) {
      try { await DB.doc('config/personal').update({ p: altas }); } catch (e) { hecho = false; return; }
    }
    if (Object.keys(altas).length || dudas.length) {
      const txt = (Object.keys(altas).length ? 'Líderes de área dados de alta (solo ven ⭐ Líderes; entran con su nómina y 000000):\n· ' + ok.join('\n· ') : '') +
        (dudas.length ? (Object.keys(altas).length ? '\n\n' : '') + 'No los pude agregar solos (dalos de alta en Configuración → Personal → ＋ Agregar persona, como líder de área):\n· ' + dudas.join('\n· ') : '');
      if (window.avisoApp) avisoApp({ titulo: '⭐ Líderes de área', texto: txt, icono: '⭐' });
    }
  }
  setInterval(correr, 3000);
})();
