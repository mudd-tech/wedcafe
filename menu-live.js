/* WED CAFE - live menu layer.
   Reads the owner's current menu from the backend and renders it into this page.
   If the request fails for any reason the page keeps exactly what it shipped with. */
(function () {
  var SB_URL = 'https://qptfvbsgvutnzydzxzer.supabase.co';
  var SB_KEY = 'sb_publishable_1vddw-L6F8z5YAOaF53pbw_dwaCLmL7';
  var SLUG = 'wedcafe';

  /* subheadings: one row, Arabic dominant at the right edge, English at the left edge */
  (function () {
    var st = document.createElement('style');
    st.textContent = '.subhead{flex-wrap:nowrap!important;gap:10px!important}' +
      '.subhead b{flex:none;white-space:nowrap}' +
      '.subhead b[dir=ltr]{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}' +
      '.subhead .acc{flex:1 1 10px;min-width:8px}';
    (document.head || document.documentElement).appendChild(st);
  })();

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function isAr(s) { return /[\u0600-\u06FF]/.test(s || ''); }
  function money(p) {
    var n = Number(p);
    if (!isFinite(n)) return '';
    return (Math.round(n * 100) / 100).toString();
  }

  /* ---- menu items ---- */
  function itemHtml(it) {
    return '<div class="item"><div class="row"><div class="nm"><h3>' + esc(it.ar) + '</h3></div>' +
      '<span class="en" dir="ltr">' + esc(it.en) + '</span>' +
      '<div class="pr">' + money(it.price) + '<small>EGP</small></div></div>' +
      (it.desc ? '<p>' + esc(it.desc) + '</p>' : '') + '</div>';
  }
  function sectionHtml(s, on) {
    var h = '<section class="sec' + (on ? ' on' : '') + '" id="' + esc(s.id) + '">';
    /* section icons removed by request (s.icon ignored) */
    h += '<div class="sechead"><b dir="ltr">' + esc(s.en) + '</b>' + (s.ar ? '<i>' + esc(s.ar) + '</i>' : '') + '</div>';
    (s.groups || []).forEach(function (g) {
      var items = (g.items || []).filter(function (it) { return !it.hidden; });
      if (!items.length) return;
      var gAr = g.ar || g.name || '', gEn = g.en || '';
      if (gAr && gEn) {
        h += '<div class="subhead"><b' + (isAr(gAr) ? '' : ' dir="ltr"') + '>' + esc(gAr) + '</b><span class="acc"></span><b dir="ltr">' + esc(gEn) + '</b></div>';
      } else if (gAr || gEn) {
        var only = gAr || gEn;
        h += '<div class="subhead"><b' + (isAr(only) ? '' : ' dir="ltr"') + '>' + esc(only) + '</b><span class="acc"></span></div>';
      }
      items.forEach(function (it) { h += itemHtml(it); });
    });
    return h + '</section>';
  }
  function bindTabs() {
    var tabs = document.querySelectorAll('#tabs button');
    tabs.forEach(function (b) {
      b.onclick = function () {
        tabs.forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        document.querySelectorAll('.sec').forEach(function (s) { s.classList.toggle('on', s.id === b.dataset.t); });
        b.scrollIntoView({ block: 'nearest', inline: 'center' });
      };
    });
    var nav = document.getElementById('tabs');
    if (nav) nav.scrollLeft = 0;
  }
  function renderMenu(d) {
    var secs = (d.sections || []).filter(function (s) { return !s.hidden; });
    if (!secs.length) return;
    var nav = document.getElementById('tabs');
    var main = document.querySelector('main');
    if (!nav || !main) return;
    nav.innerHTML = secs.map(function (s, i) {
      return '<button class="' + (i === 0 ? 'on' : '') + '" data-t="' + esc(s.id) + '" dir="ltr">' + esc(s.en) + '</button>';
    }).join('');
    main.innerHTML = secs.map(function (s, i) { return sectionHtml(s, i === 0); }).join('');
    bindTabs();
  }

  /* ---- offers ---- */
  function ocard(o) {
    var p = o.price == null || o.price === '' ? '' : esc(o.price);
    var op = o.old_price == null || o.old_price === '' ? '' : esc(o.old_price);
    var sv = o.save_ar ? esc(o.save_ar) : '';
    var h = '<article class="ocard" data-offer-id="' + esc(o.id) + '"><span class="otag">عرض</span>';
    if (o.title_ar) h += '<h3 data-field="title_ar">' + esc(o.title_ar) + '</h3>';
    if (o.title_en) h += '<span class="oen" dir="ltr" data-field="title_en">' + esc(o.title_en) + '</span>';
    if (o.desc_ar) h += '<p data-field="desc_ar">' + esc(o.desc_ar) + '</p>';
    if (p) {
      h += '<div class="oprice"><span class="now" data-field="price">' + p + '</span><span class="cur">EGP</span>';
      if (op) h += '<s data-field="old_price">' + op + '</s>';
      if (sv) h += '<span class="osave" data-field="save_ar">' + sv + '</span>';
      h += '</div>';
    }
    return h + '</article>';
  }
  function renderOffers(d) {
    var box = document.getElementById('offers');
    if (!box) return;
    var list = (d.offers || []).filter(function (o) {
      return o && o.active !== false && String(o.title_ar || o.title_en || '').trim();
    });
    var strip = box.querySelector('.ostrip');
    if (!list.length) { box.style.display = 'none'; return; }
    box.style.display = '';
    if (strip) strip.innerHTML = list.map(ocard).join('');
  }

  function boot() {
    var url = SB_URL + '/rest/v1/wedcafe_menu?slug=eq.' + SLUG + '&select=data';
    fetch(url, { headers: { apikey: SB_KEY, Accept: 'application/json' }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (rows) {
        if (!rows || !rows.length || !rows[0] || !rows[0].data) return;
        try { renderMenu(rows[0].data); } catch (e) {}
        try { renderOffers(rows[0].data); } catch (e) {}
      })
      .catch(function () { /* keep the static page */ });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
