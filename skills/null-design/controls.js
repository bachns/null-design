/* NULL design · form controls (no dependencies).
 *
 * Browsers draw their own popup for <select>, <datalist> and date, month and time inputs, and CSS
 * cannot theme it. This file upgrades plain HTML controls to NULL panels. The native control stays
 * the source of truth, so forms, `change` listeners and no-JS pages keep working. On touch devices
 * the system pickers are kept.
 *
 *   <script src="controls.js" defer></script>     upgrades the page on load
 *   NullControls.init(element)                    upgrades markup added later (safe to call twice)
 *
 *   <select>                                      select (add data-native to opt out)
 *   .date > input[type=date|month]                calendar; .date-range > .date + .date links two
 *   .inp > input[type=time]                       time field; data-slots="30" sets the list step
 *   .inp > input[list]                            combobox; data-strict allows list values only
 *   .inp > input[type=password], input[data-copy] show/hide and copy buttons
 *   .tags > input                                 several values, submitted comma-separated
 *   .num-field, .range, textarea[data-max], input[data-check-all="name"]
 *
 * Text follows the nearest `lang` (en, vi). CSS: reference.html. Rules: DESIGN.md §7.1.
 */
(function () {
  'use strict';
  var DAY = 864e5, uid = 0;
  var TXT = {
    en: { open: 'Open calendar', prevM: 'Previous month', nextM: 'Next month', prevY: 'Previous year', nextY: 'Next year', today: 'Today', thisM: 'This month', clear: 'Clear',
          bad: 'Enter a date as ', badM: 'Enter a month as ', min: 'Choose this date or later: ', max: 'Choose this date or earlier: ', need: 'This field is required.', d: 'dd', m: 'mm', y: 'yyyy',
          list: 'Show list', none: 'No matches', strict: 'Choose a value from the list.', times: 'Show times', badT: 'Enter a time as HH:MM, 00:00 to 23:59.', minT: 'Choose this time or later: ', maxT: 'Choose this time or earlier: ',
          show: 'Show', hide: 'Hide', copy: 'Copy', copied: 'Copied', noCopy: 'Could not copy. Select the text and copy it.', remove: 'Remove ', badV: 'Not valid: ', over: ' characters over the limit.' },
    vi: { open: 'Mở lịch', prevM: 'Tháng trước', nextM: 'Tháng sau', prevY: 'Năm trước', nextY: 'Năm sau', today: 'Hôm nay', thisM: 'Tháng này', clear: 'Xóa',
          bad: 'Nhập ngày theo dạng ', badM: 'Nhập tháng theo dạng ', min: 'Chọn từ ngày ', max: 'Chọn đến ngày ', need: 'Không được để trống ô này.', d: 'dd', m: 'mm', y: 'yyyy',
          list: 'Mở danh sách', none: 'Không có kết quả', strict: 'Chọn một giá trị trong danh sách.', times: 'Mở danh sách giờ', badT: 'Nhập giờ theo dạng HH:MM, từ 00:00 đến 23:59.', minT: 'Chọn từ ', maxT: 'Chọn đến ',
          show: 'Hiện', hide: 'Ẩn', copy: 'Sao chép', copied: 'Đã sao chép', noCopy: 'Không sao chép được. Hãy bôi đen rồi sao chép.', remove: 'Bỏ ', badV: 'Không hợp lệ: ', over: ' ký tự vượt giới hạn.' }
  };
  var ICON = {
    calendar: 'M8 2v4M16 2v4M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3 10h18', clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
    left: 'm15 18-6-6 6-6', right: 'm9 18 6-6-6-6', down: 'm6 9 6 6 6-6', check: 'M5 12.5l4.5 4.5L19 7', x: 'M6 6l12 12M18 6 6 18',
    eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', eyeOff: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM4 4l16 16',
    copy: 'M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2zM4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2'
  };
  var touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
  var hasPopover = 'popover' in HTMLElement.prototype;

  /* ---------- Helpers ---------- */
  function svg(n) { return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[n] + '"/></svg>'; }
  function el(tag, cls, attrs) { var e = document.createElement(tag); if (cls) e.className = cls; for (var k in attrs || {}) e.setAttribute(k, attrs[k]); return e; }
  function langOf(e) { return (e.closest('[lang]') || document.documentElement).lang || 'en'; }
  function txt(e) { return /^vi/i.test(langOf(e)) ? TXT.vi : TXT.en; }
  function fire(e, type) { e.dispatchEvent(new Event(type, { bubbles: true })); }
  function iconBtn(cls, icon, label) { var b = el('button', cls, { type: 'button', 'aria-label': label }); b.innerHTML = svg(icon); return b; }
  function nameOf(c) {
    var by = c.getAttribute('aria-label'), l = c.labels && c.labels[0]; if (by || !l) return by || '';
    l = l.cloneNode(true); l.querySelectorAll('select, input, button, svg, kbd, .note-opt').forEach(function (x) { x.remove(); }); return l.textContent.trim();
  }
  // Case- and accent-insensitive, so "da nang" finds "Đà Nẵng".
  function fold(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim(); }
  // Browsers put old values back after a reload, and a form reset skips our panels: redraw in both cases.
  // fn(true) = the form was reset, go back to the default value.
  var syncs = [];
  function onSync(input, fn) { syncs.push([input, fn]); }
  document.addEventListener('reset', function (e) { setTimeout(function () { if (!e.defaultPrevented) syncs.forEach(function (x) { if (x[0].form === e.target) x[1](true); }); }); });
  addEventListener('pageshow', function () { syncs.forEach(function (x) { x[1](false); }); });
  // One error line below the frame, linked to the input.
  function errorLine(frame, input, after) {
    var msg = el('span', 'msg', { role: 'alert', id: 'null-msg-' + (++uid) }), base = input.getAttribute('aria-describedby') || ''; msg.hidden = true; (after || frame).after(msg);
    return function (s) {
      msg.textContent = s; msg.hidden = !s; frame.classList.toggle('err', !!s); input.setCustomValidity(s || '');
      if (s) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
      var d = (s ? base + ' ' + msg.id : base).trim(); if (d) input.setAttribute('aria-describedby', d); else input.removeAttribute('aria-describedby');
    };
  }
  function place(anchor, panel, fit) {
    var r = anchor.getBoundingClientRect(), W = document.documentElement.clientWidth;
    if (fit) { panel.style.minWidth = Math.min(r.width, W - 16) + 'px'; panel.style.maxWidth = W - 16 + 'px'; }
    var w = panel.offsetWidth, h = panel.offsetHeight, below = innerHeight - r.bottom;
    panel.style.left = Math.max(8, Math.min(r.left, W - w - 8)) + 'px';
    panel.style.top = Math.max(8, below < h + 12 && r.top > below ? r.top - h - 6 : Math.min(r.bottom + 6, innerHeight - h - 8)) + 'px';
  }
  // Top layer, so a dialog or a scrolling table never clips the panel.
  function floating(anchor, panel, expander, o) {
    panel.popover = o.manual ? 'manual' : 'auto';
    panel.addEventListener('beforetoggle', function (e) {
      expander.setAttribute('aria-expanded', String(e.newState === 'open'));
      if (e.newState === 'open') { panel.style.opacity = '0'; o.open(); } else if (o.close) o.close();
    });
    panel.addEventListener('toggle', function (e) { if (e.newState === 'open') { place(anchor, panel, o.fit); panel.style.opacity = ''; if (o.shown) o.shown(); } });
    function follow(e) { if (panel.matches(':popover-open') && !(e.target instanceof Node && panel.contains(e.target))) place(anchor, panel, o.fit); }
    addEventListener('scroll', follow, true); addEventListener('resize', follow);
  }
  // Shared option list for select, combobox and time.
  function listbox(id, label) {
    var list = el('div', 'select-popover', { role: 'listbox', id: id, 'aria-label': label }), active = -1, rows = [];
    // Pressing an option must not take focus from the field.
    list.addEventListener('pointerdown', function (e) { e.preventDefault(); }); list.addEventListener('mousedown', function (e) { e.preventDefault(); });
    return {
      el: list,
      fill: function (items, empty) { // {label, note, selected, disabled, group}
        list.textContent = ''; rows = []; var group = null, box = list;
        items.forEach(function (it) {
          if ((it.group || null) !== group) {
            group = it.group || null; box = list;
            if (group) { box = el('div', 'select-group', { role: 'group', 'aria-label': group }); var h = el('div', 'select-group-label', { 'aria-hidden': 'true' }); h.textContent = group; box.append(h); list.append(box); }
          }
          var r = el('div', 'select-option' + (it.selected ? ' active' : ''), { role: 'option', id: id + '-' + rows.length, 'aria-selected': String(!!it.selected) });
          var s = el('span'); s.textContent = it.label; r.append(s);
          if (it.note) { var n = el('span', 'note-opt'); n.textContent = it.note; r.append(n); }
          if (it.selected) r.insertAdjacentHTML('beforeend', svg('check'));
          if (it.disabled) r.setAttribute('aria-disabled', 'true');
          r.item = it; rows.push(r); box.append(r);
        });
        if (!rows.length) { var e = el('div', 'select-empty', { role: 'status' }); e.textContent = empty || ''; list.append(e); }
        active = -1;
      },
      rows: function () { return rows; },
      active: function () { return rows[active]; },
      go: function (i, owner, quiet) {
        if (rows[active]) rows[active].classList.remove('cursor');
        active = i; var r = rows[i];
        if (!r) { owner.removeAttribute('aria-activedescendant'); return; }
        r.classList.add('cursor'); owner.setAttribute('aria-activedescendant', r.id);
        if (!quiet) { var a = r.offsetTop, b = a + r.offsetHeight; if (r.offsetParent === list || list.contains(r.offsetParent)) { if (a < list.scrollTop + 24) list.scrollTop = a - 30; else if (b > list.scrollTop + list.clientHeight - 24) list.scrollTop = b - list.clientHeight + 30; } }
      },
      // Next enabled row from `from` in direction d.
      next: function (from, d) { for (var i = from + d; i >= 0 && i < rows.length; i += d) if (!rows[i].item.disabled) return i; return rows[from] ? from : -1; },
      index: function () { return active; }
    };
  }

  /* ---------- Select ---------- */
  function select(sel) {
    if (sel.multiple || sel.size > 1 || sel.hasAttribute('data-native')) return;
    var inline = sel.hasAttribute('data-inline'), name = nameOf(sel);
    if (!hasPopover && !inline) return;
    var wrap = el('span', 'select'), trig = el('button', 'select-trigger', { type: 'button' }), val = el('span', 'val'), size = el('span', 'size', { 'aria-hidden': 'true' }), text = el('span', 'txt');
    text.append(val, size); trig.append(text); trig.insertAdjacentHTML('beforeend', svg('down'));
    sel.before(wrap); wrap.append(trig, sel); // trigger first: a wrapping <label> then points at it
    function sync() {
      var o = sel.selectedOptions[0]; val.textContent = o ? o.label : ''; trig.disabled = sel.disabled;
      size.textContent = Array.from(sel.options).reduce(function (a, b) { return b.label.length > a.length ? b.label : a; }, '');
    }
    onSync(sel, function () { wrap.classList.remove('err'); sync(); if (lb && inline) build(); });
    var lb; sync(); new MutationObserver(sync).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'label'] });
    if (touch && !inline) { // the real select sits invisibly on top and opens the system picker
      wrap.classList.add('system'); trig.tabIndex = -1; trig.setAttribute('aria-hidden', 'true'); sel.addEventListener('change', sync); return;
    }
    sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
    lb = listbox('null-list-' + (++uid), name); var list = lb.el, typed = '', timer;
    trig.setAttribute('role', 'combobox'); trig.setAttribute('aria-haspopup', 'listbox'); trig.setAttribute('aria-controls', list.id); trig.setAttribute('aria-expanded', String(inline));
    if (name) trig.setAttribute('aria-label', name);
    if (sel.required) trig.setAttribute('aria-required', 'true');
    ((!inline && sel.closest('label')) || wrap).after(list); // outside the label, or a click on an option would click the trigger
    function build() {
      lb.fill(Array.from(sel.options).filter(function (o) { return !o.hidden; }).map(function (o) {
        var g = o.parentElement.tagName === 'OPTGROUP' ? o.parentElement : null;
        return { label: o.label, value: o.index, selected: o.selected, disabled: o.disabled || !!(g && g.disabled), group: g && g.label };
      }));
    }
    function current() { return lb.rows().findIndex(function (r) { return r.item.selected; }); }
    function isOpen() { return inline || list.matches(':popover-open'); }
    function open() { if (!isOpen()) list.showPopover(); }
    function close() { if (!inline && isOpen()) list.hidePopover(); }
    function choose(r) {
      if (!r || r.item.disabled) return;
      var changed = sel.selectedIndex !== r.item.value; sel.selectedIndex = r.item.value; wrap.classList.remove('err'); sync();
      if (inline) { build(); lb.go(current(), trig); } else close();
      if (changed) { fire(sel, 'input'); fire(sel, 'change'); }
    }
    if (inline) { list.classList.add('inline'); build(); }
    else {
      trig.popoverTargetElement = list;
      floating(trig.closest('.rate-select') || trig, list, trig, { fit: true, open: build, shown: function () { if (lb.index() < 0) lb.go(current(), trig); }, close: function () { trig.removeAttribute('aria-activedescendant'); } });
    }
    list.addEventListener('click', function (e) { choose(e.target.closest('.select-option')); });
    trig.addEventListener('keyup', function (e) { if (e.key === ' ') e.preventDefault(); });
    trig.addEventListener('keydown', function (e) {
      var k = e.key, n = lb.rows().length, was = isOpen(), i = lb.index() < 0 ? current() : lb.index();
      if (e.ctrlKey || e.metaKey) return;
      if (k === 'Tab') { if (was && !inline) choose(lb.active()); close(); return; }
      if (k === 'Enter' || k === ' ' && !typed) { e.preventDefault(); if (was) choose(lb.active()); else open(); return; }
      if (k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault(); if (e.altKey && k === 'ArrowUp') return close(); if (!was) return open();
        lb.go(lb.next(i, k === 'ArrowDown' ? 1 : -1), trig);
      } else if (k === 'Home' || k === 'End') { e.preventDefault(); open(); lb.go(k === 'Home' ? lb.next(-1, 1) : lb.next(lb.rows().length, -1), trig); }
      else if (k.length === 1 && !e.altKey) { // type to jump
        e.preventDefault(); open(); n = lb.rows().length; clearTimeout(timer); timer = setTimeout(function () { typed = ''; }, 600); typed += fold(k) || ' ';
        for (var j = 0, from = typed.length > 1 ? Math.max(i, 0) : i + 1; j < n; j++) { var x = (from + j) % n, r = lb.rows()[x]; if (!r.item.disabled && fold(r.item.label).indexOf(typed) === 0) { lb.go(x, trig); break; } }
      }
    });
    sel.addEventListener('change', sync); sel.addEventListener('focus', function () { trig.focus(); });
    sel.addEventListener('invalid', function () { wrap.classList.add('err'); });
  }

  /* ---------- Combobox and time ---------- */
  function combo(input) {
    var frame = input.closest('.inp'), isTime = input.type === 'time'; if (!frame || !hasPopover || (isTime && touch)) return;
    var t = txt(input), strict = input.hasAttribute('data-strict'), min = input.min, max = input.max, all = [], source = !isTime && input.list;
    if (isTime) {
      var step = Math.max(1, +input.dataset.slots || 30), v = input.value;
      for (var m = 0; m < 1440; m += step) { var s = String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); if ((!min || s >= min) && (!max || s <= max)) all.push({ label: s }); }
      input.type = 'text'; input.value = v; input.inputMode = 'numeric'; input.placeholder = 'HH:MM'; input.maxLength = 5; frame.classList.add('mono');
    } else {
      if (!source) return;
      all = Array.from(source.options).map(function (o) { var note = o.getAttribute('label') || o.textContent.trim(); return { label: o.value, note: note !== o.value ? note : '', disabled: o.disabled }; });
    }
    input.removeAttribute('list'); input.autocomplete = 'off';
    var lb = listbox('null-list-' + (++uid), nameOf(input)), list = lb.el, error = errorLine(frame, input);
    var btn = iconBtn('inp-btn', isTime ? 'clock' : 'down', isTime ? t.times : t.list); btn.tabIndex = -1; frame.append(btn); frame.after(list);
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', list.id); input.setAttribute('aria-expanded', 'false');
    function build(q) {
      q = fold(q || ''); var cur = fold(input.value);
      lb.fill(all.filter(function (o) { return !q || fold(o.label + ' ' + (o.note || '')).indexOf(q) >= 0; }).map(function (o) { return { label: o.label, note: o.note, disabled: o.disabled, selected: fold(o.label) === cur }; }), t.none);
    }
    function isOpen() { return list.matches(':popover-open'); }
    function open(q) {
      if (input.disabled || input.readOnly) return;
      build(q); if (!isOpen()) list.showPopover(); else place(frame, list, true);
      if (q && lb.rows().length && strict) lb.go(lb.next(-1, 1), input); else input.removeAttribute('aria-activedescendant');
    }
    function near() { // selected row, or the first time after the typed one
      var r = lb.rows(), i = r.findIndex(function (x) { return x.item.selected; });
      return i < 0 && isTime && input.value ? r.findIndex(function (x) { return x.item.label >= input.value; }) : i;
    }
    function close() { if (isOpen()) list.hidePopover(); }
    floating(frame, list, input, { manual: true, fit: true, open: function () {}, shown: function () { if (lb.index() < 0 && near() >= 0) lb.go(near(), input); }, close: function () { lb.go(-1, input); } });
    function validate() {
      var s = input.value.trim(), hit;
      if (!s) return error(input.required ? t.need : '');
      if (isTime) {
        var p = /^(\d{1,2})[:.h]?(\d{2})$/i.exec(s) || /^(\d{1,2})[:.h]?$/i.exec(s);
        if (!p || +p[1] > 23 || +(p[2] || 0) > 59) return error(t.badT);
        s = input.value = p[1].padStart(2, '0') + ':' + (p[2] || '00');
        return error(min && s < min ? t.minT + min + '.' : max && s > max ? t.maxT + max + '.' : '');
      }
      hit = all.find(function (o) { return fold(o.label) === fold(s); });
      if (hit) input.value = hit.label;
      error(strict && !hit ? t.strict : '');
    }
    function choose(r) { if (!r || r.item.disabled) return; input.value = r.item.label; close(); fire(input, 'input'); fire(input, 'change'); }
    onSync(input, function (reset) { if (reset) error(''); });
    var picking = false;
    btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
    btn.addEventListener('click', function () { input.focus(); if (isOpen()) close(); else open(); });
    list.addEventListener('click', function (e) { picking = true; choose(e.target.closest('.select-option')); picking = false; });
    input.addEventListener('input', function (e) { if (e.isTrusted) open(input.value); });
    input.addEventListener('change', validate);
    input.addEventListener('blur', function () { if (!picking) close(); });
    input.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); if (!isOpen()) return open(); lb.go(lb.next(lb.index() < 0 && k === 'ArrowUp' ? lb.rows().length : lb.index(), k === 'ArrowDown' ? 1 : -1), input); }
      else if (k === 'Enter' && isOpen()) { if (lb.active()) { e.preventDefault(); choose(lb.active()); } else close(); }
      else if (k === 'Escape' && isOpen()) { e.preventDefault(); e.stopPropagation(); close(); }
    });
  }

  /* ---------- Date and month ---------- */
  // Dates are UTC midnights, so daylight saving never shifts a day.
  function utc(y, m, d) { var x = new Date(0); x.setUTCFullYear(y, m, d); return x; }
  function fromIso(s) { return /^\d{4}-\d{2}(-\d{2})?$/.test(s || '') ? new Date((s.length === 7 ? s + '-01' : s) + 'T00:00:00Z') : null; }
  function same(a, b) { return !!a && !!b && +a === +b; }
  function todayUtc() { var n = new Date(); return utc(n.getFullYear(), n.getMonth(), n.getDate()); }
  function addMonths(d, n) { var y = d.getUTCFullYear(), m = d.getUTCMonth() + n; return utc(y, m, Math.min(d.getUTCDate(), utc(y, m + 1, 0).getUTCDate())); }

  function date(box) {
    var input = box.querySelector('input'), inline = box.hasAttribute('data-inline'), kind = input.getAttribute('type'), isMonth = kind === 'month';
    // Desktop Firefox and Safari have no month picker and report type "text", so read the attribute.
    if (!hasPopover || (touch && !inline && input.type === kind)) return;
    var lang = langOf(box), vi = /^vi/i.test(lang), t = txt(box);
    var min0 = fromIso(input.min), min = min0, max = fromIso(input.max), value = null, required = input.required;
    var cursor = todayUtc(), months = isMonth, range = null;
    function iso(d) { return d ? d.toISOString().slice(0, isMonth ? 7 : 10) : ''; }
    function key(d) { return d.toISOString().slice(0, 10); }
    function fmt(o) { o.timeZone = 'UTC'; o.calendar = 'gregory'; var f = new Intl.DateTimeFormat(lang, o); return function (d) { var s = f.format(d); return s.charAt(0).toUpperCase() + s.slice(1); }; }
    var title = fmt({ month: 'long', year: 'numeric' }), full = fmt({ dateStyle: 'full' }), dow = fmt({ weekday: vi ? 'narrow' : 'short' }), dowLong = fmt({ weekday: 'long' }), mon = fmt({ month: vi ? 'long' : 'short' });
    // Field order (dd/mm/yyyy or mm/dd/yyyy) comes from the language.
    var parts = new Intl.DateTimeFormat(lang, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).formatToParts(utc(2000, 0, 1));
    var order = parts.filter(function (p) { return /day|month|year/.test(p.type) && !(isMonth && p.type === 'day'); }).map(function (p) { return p.type.charAt(0); });
    var sep = parts.filter(function (p) { return p.type === 'literal'; })[0].value;
    function show(d) { if (!d) return ''; var v = key(d).split('-'); return order.map(function (k) { return { y: v[0], m: v[1], d: v[2] }[k]; }).join(sep); }
    var hint = order.map(function (k) { return t[k]; }).join(sep);
    function parse(s) {
      var n = s.trim().split(/\D+/), v = { d: 1 }; if (n.length !== order.length) return null;
      order.forEach(function (k, i) { v[k] = +n[i]; });
      if (v.y < 1000 || v.y > 9999) return null;
      var d = utc(v.y, v.m - 1, v.d); return d.getUTCMonth() === v.m - 1 && d.getUTCDate() === v.d ? d : null;
    }
    function allowed(d) { if (isMonth) d = utc(d.getUTCFullYear(), d.getUTCMonth(), 1); return (!min || d >= min) && (!max || d <= max); }

    var hidden = el('input', '', { type: 'hidden' }); hidden.name = input.name; input.removeAttribute('name');
    input.type = 'text'; input.inputMode = 'numeric'; input.autocomplete = 'off'; input.placeholder = hint;
    var btn = iconBtn('date-btn', 'calendar', t.open); btn.disabled = input.disabled;
    var cal = el('div', 'cal' + (inline ? ' inline' : ''), { id: 'null-cal-' + (++uid), role: inline ? 'group' : 'dialog', 'aria-label': nameOf(input) || t.open });
    box.append(hidden, btn); box.after(cal);
    var error = errorLine(box, input, box.closest('.date-range') || cal);
    btn.setAttribute('aria-expanded', String(inline)); btn.setAttribute('aria-controls', cal.id);

    function check(d) { return d && min && d < min ? t.min + show(min) + '.' : d && max && d > max ? t.max + show(max) + '.' : ''; }
    function changed() { box.dispatchEvent(new CustomEvent('datechange', { bubbles: true, detail: iso(value) })); }
    function set(d, tell) { value = d; hidden.value = iso(d); input.value = show(d); if (d) cursor = d; error(check(d)); if (tell) changed(); }
    function cell(d, label, name, o) {
      return '<td role="gridcell" aria-selected="' + !!o.sel + '"' + (o.mid ? ' class="mid"' : '') + '><button type="button" data-d="' + key(d) + '" aria-label="' + name + '" tabindex="' + (o.focus ? 0 : -1) + '"' +
        (o.now ? ' aria-current="date"' : '') + (o.off ? ' aria-disabled="true"' : '') + (o.out ? ' class="out"' : '') + '>' + label + '</button></td>';
    }
    function render(focus) {
      var y = cursor.getUTCFullYear(), m = cursor.getUTCMonth(), now = todayUtc(), i, h = '', body = '', a0 = range && range[0], b0 = range && range[1];
      if (months) {
        for (i = 0; i < 12; i++) {
          var a = utc(y, i, 1), z = utc(y, i + 1, 0);
          body += (i % 3 ? '' : '<tr>') + cell(addMonths(cursor, i - m), mon(a), title(a), { focus: i === m, sel: value && value.getUTCFullYear() === y && value.getUTCMonth() === i,
            now: now.getUTCFullYear() === y && now.getUTCMonth() === i, off: (min && z < min) || (max && a > max) }) + (i % 3 === 2 ? '</tr>' : '');
        }
      } else {
        var first = utc(y, m, 1), start = new Date(first - ((first.getUTCDay() + 6) % 7) * DAY); // weeks start on Monday
        for (i = 0; i < 7; i++) { var w = new Date(+start + i * DAY); h += '<th scope="col" abbr="' + dowLong(w) + '">' + dow(w) + '</th>'; }
        for (i = 0; i < 42; i++) { // always 6 rows, so the panel never changes height
          var d = new Date(+start + i * DAY);
          body += (i % 7 ? '' : '<tr>') + cell(d, d.getUTCDate(), full(d), { focus: same(d, cursor), sel: same(d, value) || same(d, a0) || same(d, b0), mid: a0 && b0 && d > a0 && d < b0, now: same(d, now), off: !allowed(d), out: d.getUTCMonth() !== m }) + (i % 7 === 6 ? '</tr>' : '');
        }
      }
      var head = '<span aria-live="polite">' + (months ? y : title(cursor)) + '</span>';
      cal.innerHTML = '<div class="cal-head"><button type="button" class="cal-nav" data-go="-1" aria-label="' + (months ? t.prevY : t.prevM) + '">' + svg('left') + '</button>' +
        (isMonth ? '<span class="cal-title">' + head + '</span>' : '<button type="button" class="cal-title" data-title aria-expanded="' + months + '">' + head + svg('down') + '</button>') +
        '<button type="button" class="cal-nav" data-go="1" aria-label="' + (months ? t.nextY : t.nextM) + '">' + svg('right') + '</button></div>' +
        '<table role="grid"' + (months ? ' class="months"' : '') + ' aria-label="' + (months ? y : title(cursor)) + '">' + (h && '<thead><tr>' + h + '</tr></thead>') + '<tbody>' + body + '</tbody></table>' +
        '<div class="cal-foot"><button type="button" data-today' + (allowed(now) ? '' : ' aria-disabled="true"') + '>' + (isMonth ? t.thisM : t.today) + '</button>' + (required ? '' : '<button type="button" data-clear>' + t.clear + '</button>') + '</div>';
      var f = focus && cal.querySelector(focus === true ? 'td [tabindex="0"]' : focus); if (f) f.focus();
    }
    function done(d) {
      if (d && isMonth) d = utc(d.getUTCFullYear(), d.getUTCMonth(), 1);
      if (!inline) { cal.hidePopover(); btn.focus(); }
      set(d, true); months = isMonth; if (inline) render(true);
      if (d && api.after) api.after();
    }
    cal.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
      if (b.dataset.go) { cursor = addMonths(cursor, b.dataset.go * (months ? 12 : 1)); render('[data-go="' + b.dataset.go + '"]'); }
      else if ('title' in b.dataset) { months = !months; render('[data-title]'); }
      else if ('today' in b.dataset) done(todayUtc());
      else if ('clear' in b.dataset) done(null);
      else if (months && !isMonth) { cursor = fromIso(b.dataset.d); months = false; render(true); }
      else done(fromIso(b.dataset.d));
    });
    cal.addEventListener('keydown', function (e) {
      if (!e.target.closest('td') || e.ctrlKey || e.altKey || e.metaKey) return;
      var k = e.key, wd = (cursor.getUTCDay() + 6) % 7, m = cursor.getUTCMonth();
      var step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: months ? -3 : -7, ArrowDown: months ? 3 : 7, Home: months ? -(m % 3) : -wd, End: months ? 2 - m % 3 : 6 - wd }[k];
      if (step !== undefined) cursor = months ? addMonths(cursor, step) : new Date(+cursor + step * DAY);
      else if (k === 'PageUp' || k === 'PageDown') cursor = addMonths(cursor, (k === 'PageUp' ? -1 : 1) * (months || e.shiftKey ? 12 : 1));
      else return;
      e.preventDefault(); render(true);
    });
    input.addEventListener('change', function () {
      var s = input.value, d = parse(s);
      if (s.trim() && !d) { value = null; hidden.value = ''; error((isMonth ? t.badM : t.bad) + hint + '.'); changed(); }
      else { set(d, true); if (!d && required) error(t.need); }
      if (inline) render();
    });
    if (inline) btn.addEventListener('click', function () { render(true); });
    else {
      btn.popoverTargetElement = cal;
      floating(box, cal, btn, {
        open: function () { var n = todayUtc(); months = isMonth; cursor = value || (min && n < min ? min : max && n > max ? max : n); render(); },
        shown: function () { render(true); }
      });
    }
    var api = box.nullDate = {
      value: function () { return value; }, open: function () { if (!inline) cal.showPopover(); }, after: null,
      setMin: function (d) { min = d && (!min0 || d > min0) ? d : min0; if (value) error(check(value)); },
      setRange: function (a, b) { range = [a, b]; }
    };
    // After a reload the value can be ISO, the displayed format, or lost: take the first that reads as a date.
    set(fromIso(input.value) || parse(input.value) || fromIso(input.defaultValue)); render();
    onSync(input, function (reset) {
      if (reset) set(fromIso(input.defaultValue), true); else if (input.value !== show(value) && parse(input.value)) set(parse(input.value), true);
      months = isMonth; if (inline) render();
    });
  }
  function dateRange(box) {
    var d = Array.from(box.querySelectorAll('.date')).map(function (x) { return x.nullDate; }); if (!d[0] || !d[1]) return;
    function link() { var a = d[0].value(), b = d[1].value(); d[1].setMin(a); d[0].setRange(a, b); d[1].setRange(a, b); }
    box.addEventListener('datechange', link); link();
    d[0].after = function () { var b = d[1].value(); if (!b || b < d[0].value()) d[1].open(); }; // picked a start: go on to the end
  }

  /* ---------- Show/hide, copy ---------- */
  function reveal(input) {
    var frame = input.closest('.inp'); if (!frame) return;
    var t = txt(input), n = nameOf(input).toLowerCase(), b = iconBtn('inp-btn', 'eye', ''); frame.append(b);
    function draw() { var on = input.type === 'text'; b.innerHTML = svg(on ? 'eyeOff' : 'eye'); b.setAttribute('aria-label', (on ? t.hide : t.show) + ' ' + n); }
    b.addEventListener('click', function () { input.type = input.type === 'text' ? 'password' : 'text'; draw(); });
    if (input.form) input.form.addEventListener('submit', function () { input.type = 'password'; draw(); }); // so password managers recognise it
    onSync(input, function () { input.type = 'password'; draw(); }); draw();
  }
  function copy(input) {
    var frame = input.closest('.inp'); if (!frame) return;
    var t = txt(input), label = t.copy + ' ' + nameOf(input), b = iconBtn('inp-btn', 'copy', label), say = el('span', 'sr-only', { role: 'status' }), timer; frame.append(b, say);
    function done(ok) {
      b.innerHTML = svg(ok ? 'check' : 'x'); b.classList.toggle('ok', ok); say.textContent = ok ? t.copied : t.noCopy; b.title = say.textContent;
      if (!ok) input.select();
      clearTimeout(timer); timer = setTimeout(function () { b.innerHTML = svg('copy'); b.classList.remove('ok'); b.removeAttribute('title'); say.textContent = ''; }, 1800);
    }
    b.addEventListener('click', function () { if (!navigator.clipboard) return done(false); navigator.clipboard.writeText(input.value).then(function () { done(true); }, function () { done(false); }); });
  }

  /* ---------- Tags ---------- */
  function tags(box) {
    var input = box.querySelector('input'), t = txt(box), hidden = el('input', '', { type: 'hidden' }), error = errorLine(box, input), probe = el('input'), items = [];
    if (input.type === 'email' || input.type === 'url') probe.type = input.type;
    if (input.pattern) { probe.pattern = input.pattern; input.removeAttribute('pattern'); }
    hidden.name = input.name; input.removeAttribute('name'); input.type = 'text'; box.append(hidden);
    function draw() {
      box.querySelectorAll('.tag-item').forEach(function (x) { x.remove(); });
      items.forEach(function (v, i) { var c = el('span', 'tag-item'), s = el('span'); s.textContent = v; var b = iconBtn('', 'x', t.remove + v); b.addEventListener('click', function () { items.splice(i, 1); draw(); fire(hidden, 'change'); input.focus(); }); c.append(s, b); input.before(c); });
      hidden.value = items.join(',');
    }
    function add(text, quiet) {
      var bad = [], n = items.length;
      text.split(/[,;\s]+/).filter(Boolean).forEach(function (v) { probe.value = v; if (!probe.checkValidity()) bad.push(v); else if (items.indexOf(v) < 0) items.push(v); });
      input.value = bad.join(' '); error(bad.length ? t.badV + bad.join(', ') : ''); draw(); if (!quiet && items.length !== n) fire(hidden, 'change');
    }
    add(input.value || input.defaultValue, true);
    onSync(input, function (reset) { if (reset) { items = []; add(input.defaultValue); } });
    input.addEventListener('keydown', function (e) {
      if (e.isComposing) return;
      if ((e.key === 'Enter' || e.key === ',' || e.key === ';') && input.value.trim()) { e.preventDefault(); add(input.value); }
      else if (e.key === ',' || e.key === ';') e.preventDefault();
      else if (e.key === 'Backspace' && !input.value && items.length) { items.pop(); draw(); fire(hidden, 'change'); }
    });
    input.addEventListener('paste', function (e) { var s = e.clipboardData.getData('text'); if (/[,;\s]/.test(s.trim())) { e.preventDefault(); add(input.value + s); } });
    input.addEventListener('input', function () { if (!input.value) error(''); });
    input.addEventListener('blur', function () { if (input.value.trim()) add(input.value); });
    box.addEventListener('click', function (e) { if (e.target === box) input.focus(); });
  }

  /* ---------- Small ones ---------- */
  function numField(f) {
    var i = f.querySelector('input');
    f.addEventListener('click', function (e) { var b = e.target.closest('[data-step]'); if (!b || i.disabled || i.readOnly) return; i[b.dataset.step > 0 ? 'stepUp' : 'stepDown'](); fire(i, 'input'); fire(i, 'change'); });
  }
  function range(r) {
    var i = r.querySelector('input'), out = i.id && document.querySelector('output[for="' + i.id + '"]');
    function draw() { var a = +i.min || 0, b = i.max === '' ? 100 : +i.max; r.style.setProperty('--p', (i.value - a) / (b - a || 1)); if (out) out.textContent = i.value + (out.dataset.unit || ''); if (out && out.dataset.unit) i.setAttribute('aria-valuetext', out.textContent); }
    i.addEventListener('input', draw); i.addEventListener('change', draw); onSync(i, draw); draw();
  }
  function counter(a) {
    var max = +a.dataset.max, t = txt(a), c = el('span', 'char-count'), error = errorLine(a, a); a.after(c);
    function draw() { var n = Array.from(a.value).length; c.textContent = n + ' / ' + max; error(n > max ? n - max + t.over : ''); }
    a.addEventListener('input', draw); onSync(a, draw); draw();
  }
  function checkAll(all) {
    function kids() { return Array.from((all.form || document).querySelectorAll('input[type="checkbox"][name="' + all.dataset.checkAll + '"]')).filter(function (x) { return x !== all && !x.disabled; }); }
    function draw() { var k = kids(), n = k.filter(function (x) { return x.checked; }).length; all.checked = n > 0 && n === k.length; all.indeterminate = n > 0 && n < k.length; }
    all.addEventListener('change', function () { var on = all.checked; kids().forEach(function (x) { if (x.checked !== on) { x.checked = on; fire(x, 'change'); } }); draw(); });
    (all.form || document).addEventListener('change', function (e) { if (e.target.name === all.dataset.checkAll) draw(); }); onSync(all, draw); draw();
  }
  function otp(i) { i.addEventListener('paste', function (e) { e.preventDefault(); i.value = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, i.maxLength > 0 ? i.maxLength : 6); fire(i, 'input'); }); }

  /* ---------- Start ---------- */
  var KINDS = [['select', select], ['.date', date], ['.date-range', dateRange], ['.inp > input[type="time"], .inp > input[list]', combo], ['.inp > input[type="password"]', reveal], ['.inp > input[data-copy]', copy],
    ['.tags', tags], ['.num-field', numField], ['.range', range], ['textarea[data-max]', counter], ['input[data-check-all]', checkAll], ['input[autocomplete="one-time-code"]', otp]];
  function init(root) {
    KINDS.forEach(function (k, n) {
      (root || document).querySelectorAll(k[0]).forEach(function (e) { var d = e.nullReady || (e.nullReady = {}); if (d[n]) return; d[n] = true; try { k[1](e); } catch (x) { console.error('NullControls', k[0], e, x); } }); // one bad field never stops the rest
    });
  }
  window.NullControls = { init: init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); }); else init();
})();
