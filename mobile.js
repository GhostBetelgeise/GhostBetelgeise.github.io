(function () {
  "use strict";

  // Свайп и касание на телефоне, выбор стороны при наведении мыши на руку и убранная строка терминала.
  // Настройки (меняй здесь):
  var HOVER_SELECT = true;   // false: на компьютере сторона выбирается только кликом
  var TAP_SELECT = true;     // false: на телефоне сторона выбирается только свайпом или нажатием на руку
  var HOVER_MS = 450;        // сколько мс держать курсор на руке, чтобы сторона выбралась
  var SWIPE_MIN = 48;        // минимальный сдвиг пальца по горизонтали, px
  var SWIPE_RATIO = 1.6;     // горизонтальное движение должно преобладать над вертикальным, иначе это прокрутка
  var SWIPE_MAX_MS = 700;    // дольше этого жест не считается свайпом

  // С этих элементов свайп и касание не работают: ссылки, кнопки, нижняя панель с лентой, звук, лилия, контакты.
  var IGNORE = "a,button,input,textarea,select,.bar,.snd-panel,.lily,.contact-list";

  // Положения: красная слева, ничего не выбрано по центру, синяя справа.
  var ORDER = ["red", "", "blue"];

  // Печатная строка терминала сверху создаётся в desktop.js; здесь убираем её из страницы.
  var term = document.querySelector(".top .term");
  if (term) term.remove();

  function handEl(side) { return document.querySelector(".hand-" + side); }
  function current() { return document.body.dataset.focus || ""; }

  // Шаг на одно положение влево (-1) или вправо (+1). Клик по руке делает то же, что нажатие пальцем.
  function go(step) {
    var i = ORDER.indexOf(current());
    var next = Math.max(0, Math.min(ORDER.length - 1, i + step));
    if (next === i) return;
    var target = ORDER[next] || current();
    var el = handEl(target);
    if (el) el.click();
  }

  var sx = 0, sy = 0, st = 0, tracking = false;

  addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) { tracking = false; return; }
    var t = e.touches[0];
    tracking = !(e.target.closest && e.target.closest(IGNORE));
    sx = t.clientX; sy = t.clientY; st = e.timeStamp;
  }, { passive: true });

  addEventListener("touchend", function (e) {
    if (!tracking) return;
    tracking = false;
    var t = e.changedTouches[0];
    var dx = t.clientX - sx, dy = t.clientY - sy;
    if (e.timeStamp - st > SWIPE_MAX_MS) return;
    if (Math.abs(dx) < SWIPE_MIN || Math.abs(dx) < Math.abs(dy) * SWIPE_RATIO) return;
    go(dx > 0 ? -1 : 1);   // палец вправо: к красной стороне, влево: к синей
  }, { passive: true });

  addEventListener("touchcancel", function () { tracking = false; }, { passive: true });

  // Касание колонки на телефоне: перейти на эту сторону. Повторное касание той же стороны ничего не делает.
  if (TAP_SELECT && matchMedia("(hover: none)").matches) {
    document.querySelectorAll(".side").forEach(function (col) {
      col.addEventListener("click", function (e) {
        if (e.target.closest && e.target.closest(IGNORE)) return;
        var sel = window.getSelection && window.getSelection();
        if (sel && String(sel).length) return;
        var side = col.classList.contains("red") ? "red" : "blue";
        if (current() === side) return;
        var el = handEl(side);
        if (el) el.click();
      });
    });
  }

  // Наведение мыши на руку: после небольшой задержки выбирается эта сторона. Снять выбор можно кликом или Esc.
  if (HOVER_SELECT && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var timer = null;
    ["red", "blue"].forEach(function (side) {
      var el = handEl(side);
      if (!el) return;
      el.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "mouse") return;
        clearTimeout(timer);
        timer = setTimeout(function () { if (current() !== side) el.click(); }, HOVER_MS);
      });
      el.addEventListener("pointerleave", function () { clearTimeout(timer); });
    });
  }
})();
