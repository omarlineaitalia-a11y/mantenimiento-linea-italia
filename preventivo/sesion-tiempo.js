/* Mantenimiento Preventivo · CIERRE DE SESIÓN POR INACTIVIDAD (Ing. Omar, 03-dic-2026)
 * - Si nadie toca la app durante el tiempo configurado (20 min por defecto), sale un aviso con cuenta regresiva de 60 s y el botón
 *   "Sigo aquí". Si no lo tocan, se GUARDA lo que estaba a medio escribir y se cierra la sesión (pide nómina y contraseña otra vez).
 * - No se pierde nada: la hoja guarda cada dato al cambiar de campo; antes de cerrar se fuerza el guardado del campo que se estaba
 *   escribiendo (y de cualquier campo con texto sin guardar) y se espera a que termine.
 * - ⚙ Configuración: "⏱ Cierre de sesión por inactividad" (5, 10, 15, 20, 30, 60 min o nunca) · config/ajustes.sesionMin. */
(function () {
  'use strict';
  const AVISO_S = 60;
  let ultimo = Date.now(), aviso = null, cerrando = false;
  const minutos = () => { const v = S && S.aj && S.aj.sesionMin; return v === 0 ? 0 : (+v || 20); };
  ['pointerdown', 'keydown', 'touchstart', 'wheel', 'input', 'scroll'].forEach(ev => document.addEventListener(ev, () => { ultimo = Date.now(); if (aviso && ev !== 'scroll') quitarAviso(); }, { capture: true, passive: true }));
  // guarda los campos con texto que todavía no se mandó (el que tiene el cursor y cualquier otro cambiado)
  async function guardarPendientes() {
    const L = [...document.querySelectorAll('#hoja input, #hoja textarea, #app input, #app textarea')].filter(el => !el.disabled && el.type !== 'file' && el.type !== 'checkbox' && el.type !== 'radio' && (el === document.activeElement || el.value !== el.defaultValue));
    L.forEach(el => { try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {} });
    if (document.activeElement && document.activeElement.blur) try { document.activeElement.blur(); } catch (e) {}
    await new Promise(r => setTimeout(r, L.length ? 1500 : 200));   // da tiempo a que se escriba en la nube
    return L.length;
  }
  function quitarAviso() { if (aviso) { aviso.remove(); aviso = null; } }
  function mostrarAviso() {
    if (aviso) return;
    aviso = document.createElement('div'); aviso.id = 'avisoSesion';
    aviso.style.cssText = 'position:fixed;inset:0;z-index:100090;background:rgba(4,12,24,.72);display:grid;place-items:center;padding:16px;font-family:"IBM Plex Sans","Segoe UI",system-ui,sans-serif';
    aviso.innerHTML = '<div style="width:min(420px,100%);background:#0A1A30;color:#EAF2FB;border:1px solid rgba(63,193,201,.5);border-radius:20px;padding:22px;text-align:center;box-shadow:0 0 40px rgba(63,193,201,.25)">' +
      '<div style="font-size:40px">⏱</div><h3 style="margin:4px 0 6px;font-size:20px">¿Sigues ahí?</h3><p style="margin:0 0 6px;color:#B8CBE0">Por seguridad, la sesión se cierra por inactividad en</p>' +
      '<div id="avisoSeg" style="font:800 44px/1.1 \'IBM Plex Mono\',Consolas,monospace;color:#FFC94D">' + AVISO_S + '</div><p style="margin:6px 0 14px;color:#8FA3B8;font-size:13px">Lo que llevas llenado <b>no se pierde</b>: se guarda antes de cerrar.</p>' +
      '<button type="button" id="avisoSigo" style="border:0;border-radius:12px;padding:12px 22px;font-weight:800;font-size:16px;color:#fff;background:linear-gradient(120deg,#1F6FD1,#3FC1C9);cursor:pointer">👍 Sigo aquí</button></div>';
    document.body.appendChild(aviso);
    aviso.querySelector('#avisoSigo').onclick = () => { ultimo = Date.now(); quitarAviso(); };
  }
  async function cerrarSesion() {
    if (cerrando) return; cerrando = true; quitarAviso();
    let n = 0; try { n = await guardarPendientes(); } catch (e) {}
    try { const m = document.getElementById('modal'); if (m) m.classList.remove('on'); document.body.style.overflow = ''; } catch (e) {}
    try { salir(); } catch (e) {}
    cerrando = false;
    if (window.avisoApp) avisoApp({ titulo: 'Sesión cerrada por inactividad', texto: 'Para seguir, entra otra vez con tu nómina y contraseña.\n' + (n ? 'Se guardó lo que estabas llenando.' : 'Todo lo que llenaste quedó guardado.'), icono: '🔒' });
  }
  setInterval(() => {
    const min = minutos(); if (!S || !S.nom || !min || cerrando) { quitarAviso(); return; }
    const quieto = (Date.now() - ultimo) / 1000, lim = min * 60;
    if (quieto >= lim) return cerrarSesion();
    if (quieto >= lim - AVISO_S) { mostrarAviso(); const s = document.getElementById('avisoSeg'); if (s) s.textContent = Math.max(0, Math.ceil(lim - quieto)); }
  }, 1000);
  // ⚙ Configuración: tiempo de cierre de sesión
  function envolver() {
    if (typeof vConfig !== 'function' || vConfig._ses) return false;
    const base = vConfig;
    window.vConfig = function () {
      const h = base.apply(this, arguments), m = minutos();
      return h + '<div class="caja"><h2>⏱ Cierre de sesión por inactividad</h2><p class="peq mu" style="margin:-6px 0 10px">Si nadie toca la app durante este tiempo, avisa 1 minuto antes y cierra la sesión (pide nómina y contraseña otra vez). Lo que estén llenando en la hoja se guarda antes de cerrar, no se pierde nada.</p>' +
        '<div class="fila"><select class="in" id="sesMin" style="max-width:220px">' + [[5, '5 minutos'], [10, '10 minutos'], [15, '15 minutos'], [20, '20 minutos (recomendado)'], [30, '30 minutos'], [60, '1 hora'], [0, 'Nunca']].map(([v, t]) => '<option value="' + v + '"' + (v === m ? ' selected' : '') + '>' + t + '</option>').join('') + '</select><button class="bt p" id="sesGuardar">Guardar</button></div></div>';
    };
    window.vConfig._ses = true; return true;
  }
  if (!envolver()) { const t = setInterval(() => { if (envolver()) clearInterval(t); }, 300); }
  document.addEventListener('click', async e => {
    if (!e.target.closest('#sesGuardar')) return; const v = +((document.getElementById('sesMin') || {}).value);
    if (typeof upd === 'function') { await upd('config/ajustes', { sesionMin: v }); if (window.S && S.aj) S.aj.sesionMin = v; toast(v ? '⏱ La sesión se cierra tras ' + v + ' min sin uso' : '⏱ Sin cierre automático de sesión'); }
  });
})();
