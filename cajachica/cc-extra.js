/* Caja Chica · SIN INTERNET y CIERRE DE SESIÓN POR INACTIVIDAD (Ing. Omar, 04-dic-2026)
 * 1) Aviso "📴 Sin internet": la app sigue funcionando con lo guardado en el equipo; lo que se capture se sube solo al volver la red.
 * 2) Si nadie toca la app durante el tiempo configurado (10 min por defecto), avisa 60 s antes ("Sigo aquí") y regresa a la
 *    pantalla de nómina. Lo que se estaba capturando NO se pierde: la pantalla de nómina se pone encima y, al volver a entrar,
 *    sigue ahí. ⚙ Configuración → "⏱ Cierre de sesión por inactividad" (config/sesion.min). */
(function () {
  'use strict';
  const AVISO_S = 60; let MIN = 10, ultimo = Date.now(), aviso = null;
  // ---------- aviso de conexión
  function franja() {
    let b = document.getElementById('ccRed');
    if (navigator.onLine) { if (b) { b.textContent = '✅ De nuevo en línea: subiendo lo capturado'; b.style.background = '#1E8E5A'; setTimeout(() => { if (navigator.onLine && b) b.remove(); }, 3500); } return; }
    if (!b) { b = document.createElement('div'); b.id = 'ccRed'; b.style.cssText = 'position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:100095;color:#fff;font:700 14px "Segoe UI",system-ui,sans-serif;padding:8px 14px;border-radius:999px;box-shadow:0 6px 18px rgba(0,0,0,.3);max-width:94vw;text-align:center'; document.body.appendChild(b); }
    b.style.background = '#B4610E'; b.textContent = '📴 Sin internet · trabajas con lo guardado en este equipo; lo que captures se sube solo al volver la red';
  }
  window.addEventListener('online', franja); window.addEventListener('offline', franja);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', franja); else franja();
  // ---------- cierre por inactividad
  ['pointerdown', 'keydown', 'touchstart', 'wheel', 'input'].forEach(ev => document.addEventListener(ev, () => { ultimo = Date.now(); if (aviso) quitar(); }, { capture: true, passive: true }));
  function quitar() { if (aviso) { aviso.remove(); aviso = null; } }
  function mostrar() {
    if (aviso) return; aviso = document.createElement('div');
    aviso.style.cssText = 'position:fixed;inset:0;z-index:100090;background:rgba(4,12,24,.72);display:grid;place-items:center;padding:16px;font-family:"Segoe UI",system-ui,sans-serif';
    aviso.innerHTML = '<div style="width:min(400px,100%);background:#0A1A30;color:#EAF2FB;border:1px solid rgba(63,193,201,.5);border-radius:20px;padding:22px;text-align:center"><div style="font-size:40px">⏱</div><h3 style="margin:4px 0 6px">¿Sigues ahí?</h3><p style="margin:0 0 6px;color:#B8CBE0">Por seguridad, la caja chica se cierra por inactividad en</p><div id="ccSeg" style="font:800 44px/1.1 Consolas,monospace;color:#FFC94D">' + AVISO_S + '</div><p style="margin:6px 0 14px;color:#8FA3B8;font-size:13px">Lo que estás capturando no se pierde.</p><button type="button" id="ccSigo" style="border:0;border-radius:12px;padding:12px 22px;font-weight:800;font-size:16px;color:#fff;background:linear-gradient(120deg,#1F6FD1,#3FC1C9);cursor:pointer">👍 Sigo aquí</button></div>';
    document.body.appendChild(aviso); aviso.querySelector('#ccSigo').onclick = () => { ultimo = Date.now(); quitar(); };
  }
  function cerrar() {
    quitar(); try { sessionStorage.removeItem('cc_nom'); } catch (e) {}
    try { YO = null; } catch (e) {}
    try { pantallaNomina('🔒 Sesión cerrada por inactividad. Entra otra vez con tu nómina.'); } catch (e) { location.reload(); }
  }
  setInterval(() => {
    let yo = null; try { yo = YO; } catch (e) {}
    const nomina = document.getElementById('nomina'), enNomina = nomina && nomina.offsetParent !== null && getComputedStyle(nomina).display !== 'none';
    if (!yo || !MIN || enNomina) { quitar(); ultimo = Date.now(); return; }
    const quieto = (Date.now() - ultimo) / 1000, lim = MIN * 60;
    if (quieto >= lim) return cerrar();
    if (quieto >= lim - AVISO_S) { mostrar(); const s = document.getElementById('ccSeg'); if (s) s.textContent = Math.max(0, Math.ceil(lim - quieto)); }
  }, 1000);
  // tiempo configurado (compartido para todos los equipos)
  (function leer() { try { if (typeof DB === 'undefined' || !DB) return setTimeout(leer, 1000); DB.doc('config/sesion').onSnapshot(s => { const v = s.exists ? (s.data() || {}).min : null; MIN = v === 0 ? 0 : (+v || 10); }, () => {}); } catch (e) { setTimeout(leer, 2000); } })();
  // ⚙ Configuración: selector
  if (typeof pConfig === 'function' && !pConfig._ses) {
    const base = pConfig;
    window.pConfig = async function () {
      const r = await base.apply(this, arguments);
      try { const c = document.getElementById('t-config'); if (c && !document.getElementById('ccSesCaja')) { const d = document.createElement('div'); d.id = 'ccSesCaja'; d.className = 'card solo-admin'; d.style.marginBottom = '16px';
        d.innerHTML = '<h2>⏱ Cierre de sesión por inactividad</h2><p class="small muted" style="margin-top:0">Si nadie toca la caja chica durante este tiempo, avisa 1 minuto antes y regresa a la pantalla de nómina. Lo que estén capturando no se pierde.</p><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><select id="ccSesMin">' + [[5, '5 minutos'], [10, '10 minutos (recomendado)'], [15, '15 minutos'], [30, '30 minutos'], [60, '1 hora'], [0, 'Nunca']].map(([v, t]) => '<option value="' + v + '"' + (v === MIN ? ' selected' : '') + '>' + t + '</option>').join('') + '</select><button class="btn pri" type="button" id="ccSesOk">Guardar</button></div>';
        c.insertBefore(d, c.firstChild);
        d.querySelector('#ccSesOk').onclick = async () => { const v = +d.querySelector('#ccSesMin').value; try { await DB.doc('config/sesion').set({ min: v }); MIN = v; toast(v ? '⏱ Se cierra tras ' + v + ' min sin uso' : '⏱ Sin cierre automático'); } catch (x) { toast('No se pudo guardar (' + (x.code || x.message) + ')'); } }; } } catch (e) {}
      return r;
    };
    window.pConfig._ses = true;
  }
})();
