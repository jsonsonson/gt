/* GTA Vice City mobile controls. Uses only the local GamepadEmulator library. */
(function () {
  'use strict';

  // Alguns WebViews do Android informam pointer:fine ou maxTouchPoints=0 mesmo tendo tela touch.
  // Não use essas detecções para esconder os controles.
  if (!window.GamepadEmulator) return;

  var emulator;
  try {
    emulator = new GamepadEmulator();
  } catch (error) {
    console.warn('Controles móveis indisponíveis:', error);
    return;
  }

  var gamepad = emulator.AddEmulatedGamepad(0, true);
  if (!gamepad) return;
  var padIndex = gamepad.index;
  window.gtaMobileGamepad = emulator;

  var style = document.createElement('style');
  style.textContent = [
    /* Sempre visível de propósito: não depende de DPI, touch, orientação ou tipo de ponteiro. */
    '#gta-mobile-controls{position:fixed;inset:0;z-index:2147483647;display:block!important;pointer-events:none;touch-action:none;-webkit-user-select:none;user-select:none}',
    '#gta-mobile-controls button{appearance:none;-webkit-appearance:none;pointer-events:auto;touch-action:none;color:#fff;border:1px solid rgba(255,255,255,.48);font:800 10px/1 system-ui,sans-serif;text-shadow:0 1px 2px #000;background:radial-gradient(circle at 32% 25%,rgba(255,255,255,.34),rgba(60,100,150,.55) 52%,rgba(8,16,31,.72));box-shadow:inset 0 1px 2px rgba(255,255,255,.3),0 3px 12px rgba(0,0,0,.45)}',
    '#gta-mobile-controls button.pressed{transform:scale(.91);filter:brightness(1.45);background:#c5326e}',
    '.gta-stick{position:absolute;left:max(18px,env(safe-area-inset-left));bottom:max(22px,env(safe-area-inset-bottom));width:150px;height:150px;border:1px solid rgba(255,255,255,.25);border-radius:50%;pointer-events:auto;touch-action:none;background:radial-gradient(circle,rgba(105,194,255,.2),rgba(8,18,38,.2) 66%,transparent 67%);box-shadow:inset 0 0 24px rgba(0,0,0,.4)}',
    '.gta-stick:before,.gta-stick:after{content:"";position:absolute;background:rgba(255,255,255,.14)}',
    '.gta-stick:before{left:8px;right:8px;top:50%;height:1px}.gta-stick:after{top:8px;bottom:8px;left:50%;width:1px}',
    '.gta-knob{position:absolute;left:50%;top:50%;width:62px;height:62px;margin:-31px;border-radius:50%;pointer-events:none;background:radial-gradient(circle at 32% 25%,#b8e7ff,rgba(49,120,190,.74) 50%,rgba(7,24,51,.9));box-shadow:inset 0 1px 2px #fff8,0 3px 10px #0008}',
    '.gta-actions{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));width:218px;height:218px;pointer-events:none}.gta-actions button{position:absolute;width:56px;height:56px;border-radius:50%}.gta-actions .gta-fire{right:0;top:54px;width:76px;height:76px;background:radial-gradient(circle at 32% 25%,#ffc2ae,rgba(205,51,82,.77) 52%,rgba(84,10,35,.85))}.gta-actions .gta-jump{right:72px;top:0}.gta-actions .gta-enter{left:0;top:77px;font-size:9px}.gta-actions .gta-run{right:73px;bottom:0;font-size:9px}.gta-actions .gta-aim{right:0;bottom:0;width:46px;height:46px;font-size:9px}',
    '.gta-top{position:absolute;top:max(10px,env(safe-area-inset-top));left:max(10px,env(safe-area-inset-left));display:flex;gap:7px;pointer-events:auto}.gta-top button{width:45px;height:36px;border-radius:10px;font-size:9px}',
    '#gta-look{position:absolute;left:30%;right:28%;top:0;bottom:18%;pointer-events:auto;touch-action:none}#gta-touch-note{position:absolute;top:max(12px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);padding:5px 9px;border-radius:999px;color:#fff;background:#0007;font:600 10px/1 system-ui,sans-serif;white-space:nowrap;pointer-events:none}',
    '@media (orientation:portrait){.gta-stick{transform:scale(.78);transform-origin:left bottom}.gta-actions{transform:scale(.78);transform-origin:right bottom}}',
    '#gta-mobile-controls [data-debug-label]{display:block!important}'
  ].join('');
  document.head.appendChild(style);

  var root = document.getElementById('gta-mobile-controls');
  if (!root) {
    root = document.createElement('div');
    root.id = 'gta-mobile-controls';
    root.setAttribute('aria-label', 'Controles para celular');
    root.innerHTML = '<div id="gta-look" aria-label="Câmera"></div><div class="gta-stick" id="gta-move"><div class="gta-knob" id="gta-knob"></div></div><div class="gta-actions"><button class="gta-jump" data-buttons="2">JMP</button><button class="gta-fire" data-buttons="1,7">FIRE</button><button class="gta-enter" data-buttons="3">AUTO</button><button class="gta-run" data-buttons="0">RUN</button><button class="gta-aim" data-buttons="1,6">AIM</button></div><div class="gta-top"><button data-buttons="4">L1</button><button data-buttons="5">R1</button><button data-buttons="8">CAM</button><button data-buttons="9">MENU</button></div>';
    document.body.appendChild(root);
  }

  var canvas = document.getElementById('canvas');
  var axes = [0, 0, 0, 0], pressed = Object.create(null), movePointer = null, lookPointer = null;
  function setAxis(index, value) { axes[index] = Math.max(-1, Math.min(1, value)); emulator.MoveAxis(padIndex, index, axes[index]); }
  function setButtons(ids, value) { ids.forEach(function (id) { emulator.PressButton(padIndex, id, value, value > 0); }); }
  function reset() {
    Object.keys(pressed).forEach(function (key) { setButtons(pressed[key], 0); delete pressed[key]; });
    movePointer = lookPointer = null;
    for (var i = 0; i < 4; i++) setAxis(i, 0);
    document.querySelectorAll('#gta-mobile-controls .pressed').forEach(function (button) { button.classList.remove('pressed'); });
    document.getElementById('gta-knob').style.transform = 'translate(0,0)';
  }
  root.querySelectorAll('[data-buttons]').forEach(function (button) {
    var ids = button.dataset.buttons.split(',').map(Number), key = button.dataset.buttons, pointers = Object.create(null);
    function down(event) { event.preventDefault(); if (canvas) canvas.focus(); pointers[event.pointerId] = true; pressed[key] = ids; setButtons(ids, 1); button.classList.add('pressed'); try { button.setPointerCapture(event.pointerId); } catch (_) {} }
    function up(event) { if (!pointers[event.pointerId]) return; event.preventDefault(); delete pointers[event.pointerId]; if (!Object.keys(pointers).length) { setButtons(ids, 0); delete pressed[key]; button.classList.remove('pressed'); } }
    button.addEventListener('pointerdown', down, { passive: false });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) { button.addEventListener(type, up, { passive: false }); });
  });
  var move = document.getElementById('gta-move'), knob = document.getElementById('gta-knob'), look = document.getElementById('gta-look');
  function stick(event) { var rect = move.getBoundingClientRect(), x = (event.clientX - rect.left - rect.width / 2) / (rect.width * .34), y = (event.clientY - rect.top - rect.height / 2) / (rect.height * .34), distance = Math.hypot(x, y); if (distance > 1) { x /= distance; y /= distance; } return { x: x, y: y }; }
  function moveTo(event) { var value = stick(event); setAxis(0, value.x); setAxis(1, value.y); knob.style.transform = 'translate(' + Math.round(value.x * 42) + 'px,' + Math.round(value.y * 42) + 'px)'; }
  move.addEventListener('pointerdown', function (event) { event.preventDefault(); movePointer = event.pointerId; moveTo(event); try { move.setPointerCapture(event.pointerId); } catch (_) {} }, { passive: false });
  move.addEventListener('pointermove', function (event) { if (event.pointerId === movePointer) { event.preventDefault(); moveTo(event); } }, { passive: false });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) { move.addEventListener(type, function (event) { if (event.pointerId === movePointer) { movePointer = null; setAxis(0, 0); setAxis(1, 0); knob.style.transform = 'translate(0,0)'; } }); });
  window.gtaCameraEnabled = true;
  look.addEventListener('pointerdown', function (event) { event.preventDefault(); if (!window.gtaCameraEnabled) return; lookPointer = { id: event.pointerId, x: event.clientX, y: event.clientY }; try { look.setPointerCapture(event.pointerId); } catch (_) {} }, { passive: false });
  look.addEventListener('pointermove', function (event) { if (!window.gtaCameraEnabled || !lookPointer || event.pointerId !== lookPointer.id) return; event.preventDefault(); var dx=event.clientX-lookPointer.x,dy=event.clientY-lookPointer.y;lookPointer.x=event.clientX;lookPointer.y=event.clientY;var rect=canvas.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;canvas.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:cx+dx,clientY:cy+dy,movementX:dx,movementY:dy})); }, { passive: false });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) { look.addEventListener(type, function (event) { if (lookPointer && event.pointerId === lookPointer.id) { lookPointer = null; setAxis(2, 0); setAxis(3, 0); } }); });
  window.addEventListener('blur', reset); window.addEventListener('pagehide', reset); document.addEventListener('visibilitychange', function () { if (document.hidden) reset(); });

  // Sem lógica de ocultação neste teste: os botões devem aparecer em qualquer tela.
  root.classList.add('ready');
})();
