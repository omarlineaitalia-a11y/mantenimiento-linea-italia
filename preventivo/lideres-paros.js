/* Mantenimiento Preventivo · LÍDERES DE ÁREA tomados de Control de Paros (Ing. Omar, 02-dic-2026)
 * Daniel, Luis Hernández, Guadalupe Tovar y Juan Manuel Díaz ya están como usuarios en Paros. Al entrar un administrador
 * (Ing. Omar / quien da accesos) se buscan en el personal de Paros y se dan de alta aquí como LÍDER DE ÁREA:
 *   - solo ven la ventana ⭐ Líderes (liberan los preventivos de máquinas tipo A con estrellas);
 *   - entran con su nómina y la contraseña 000000; la app les pide crear la suya.
 * Búsqueda flexible (v2): sin acentos, Z=S y V=B ("Díaz" = "Dias", "Tovar" = "Tobar"), en cualquier orden; basta el apellido
 * (obligatorio) y, si hay varios con ese apellido, desempata con el nombre. Sin duplicar: si la nómina ya existe no se toca.
 * Si no queda UNA sola persona, no se agrega y se avisa con los candidatos (con su nómina) para darlo de alta a mano. */
(function () {
  'use strict';
  // obligatorias (apellido) · opcionales (nombre, para desempatar)
  const BUSCAR = [
    { t: 'Daniel', ob: ['DANIEL'], op: [] },
    { t: 'Luis Hernández', ob: ['HERNANDES'], op: ['LUIS'] },
    { t: 'Guadalupe Tovar', ob: ['TOBAR'], op: ['GUADALUPE', 'LUPE'] },
    { t: 'Juan Manuel Díaz', ob: ['DIAS'], op: ['JUAN', 'MANUEL'] }
  ];
  const nrm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const fon = s => nrm(s).replace(/Z/g, 'S').replace(/V/g, 'B');   // "Díaz" = "DIAS", "Tovar" = "TOBAR"
  let hecho = false;
  async function correr() {
    if (hecho || typeof otorga !== 'function' || !S || !S.nom || !otorga() || typeof firebase === 'undefined' || !Object.keys(S.pers || {}).length) return;
    hecho = true;
    let P = {}; try { const d = await firebase.firestore().doc('apps/paros/config/personal').get(); P = (d.exists && (d.data() || {}).p) || {}; } catch (e) { hecho = false; return; }
    const altas = {}, ok = [], dudas = [];
    for (const b of BUSCAR) {
      // candidatos: tienen el apellido; fuera administradores y personal de mantenimiento (ej. Jacobo Daniel es técnico)
      let cand = Object.entries(P).map(([k, p]) => ({ k, p, w: fon(p.n).split(' ') })).filter(x => x.p.a !== false && b.ob.every(o => x.w.includes(o)) && !['mtto', 'admin', 'general'].includes(x.p.r) && x.p.dep !== 'mtto' && !(S.pers[x.k] && S.pers[x.k].tec));
      if (cand.length > 1 && b.op.length) { const pts = x => b.op.filter(o => x.w.includes(o)).length, mx = Math.max(...cand.map(pts)); if (mx > 0) cand = cand.filter(x => pts(x) === mx); }
      if (cand.length !== 1) { dudas.push(b.t + (cand.length ? ' → ' + cand.length + ' coincidencias: ' + cand.map(x => x.p.n + ' (' + x.k + ')').join(', ') : ' → no lo encontré en el personal de Paros')); continue; }
      const { k, p } = cand[0];
      if (S.pers[k]) { if (!(S.pers[k].pant || []).includes(5)) dudas.push(b.t + ' → la nómina ' + k + ' ya existe en Preventivo con otro puesto; no la cambié'); else ok.push(p.n + ' · ' + k + ' (ya estaba)'); continue; }
      altas[k] = { n: nrm(p.n), r: 'usuario', a: true, puesto: 'Líder de área', pant: [5], tec: '', desde: 'Control de Paros', alta: new Date().toISOString() };
      ok.push(p.n + ' · nómina ' + k);
    }
    if (Object.keys(altas).length) { try { await DB.doc('config/personal').update({ p: altas }); } catch (e) { hecho = false; return; } }
    const nuevos = Object.keys(altas).length;
    if (nuevos || dudas.length) {
      const txt = (ok.length ? 'Líderes de área (solo ven ⭐ Líderes; entran con su nómina y 000000):\n· ' + ok.join('\n· ') : '') +
        (dudas.length ? (ok.length ? '\n\n' : '') + 'Revisar (dalos de alta en Configuración → Personal → ＋ Agregar persona, como líder de área):\n· ' + dudas.join('\n· ') : '');
      if (window.avisoApp) avisoApp({ titulo: '⭐ Líderes de área', texto: txt, icono: '⭐' });
    }
  }
  setInterval(correr, 3000);
})();
