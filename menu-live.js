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
    /* a section only shows when it has at least one visible, named item:
       a half-built section in the dashboard never leaves an empty tab for a customer */
    var hasItems = function (s) {
      return (s.groups || []).some(function (g) {
        return (g.items || []).some(function (it) {
          return it && !it.hidden && String(it.ar || it.en || '').trim();
        });
      });
    };
    var secs = (d.sections || []).filter(function (s) { return !s.hidden && hasItems(s); });
    if (!secs.length) return;
    var nav = document.getElementById('tabs');
    var main = document.querySelector('main') || document.body;
    if (!nav) return;
    nav.innerHTML = secs.map(function (s, i) {
      return '<button class="' + (i === 0 ? 'on' : '') + '" data-t="' + esc(s.id) + '" dir="ltr">' + esc(s.en || s.ar) + '</button>';
    }).join('');
    var old = Array.prototype.slice.call(main.querySelectorAll('section.sec'));
    var holder = document.createElement('div');
    holder.innerHTML = secs.map(function (s, i) { return sectionHtml(s, i === 0); }).join('');
    var fresh = Array.prototype.slice.call(holder.children);
    var ref = old[0] || null;
    fresh.forEach(function (n) { main.insertBefore(n, ref); });
    old.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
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
  function offersBox() {
    var box = document.getElementById('offers') || document.querySelector('section.offers') || document.querySelector('.offers');
    if (box) return box;
    /* the page ships without an offers block: build it in the same shape as the original */
    var sec = document.createElement('section');
    sec.className = 'offers';
    sec.id = 'offers';
    sec.innerHTML = '<div class="ohead"><b>العروض</b><i>Offers</i></div><div class="ostrip"></div>';
    var main = document.querySelector('main');
    if (main && main.parentNode) main.parentNode.insertBefore(sec, main);
    else document.body.insertBefore(sec, document.body.firstChild);
    return sec;
  }
  function renderOffers(d) {
    var list = (d.offers || []).filter(function (o) {
      return o && o.active !== false && String(o.title_ar || o.title_en || '').trim();
    });
    var existing = document.getElementById('offers') || document.querySelector('section.offers') || document.querySelector('.offers');
    if (!list.length) { if (existing) existing.style.display = 'none'; return; }
    var box = offersBox();
    box.style.display = '';
    var strip = box.querySelector('.ostrip');
    if (!strip) {
      strip = document.createElement('div'); strip.className = 'ostrip';
      box.appendChild(strip);
    }
    strip.innerHTML = list.map(ocard).join('');
  }

  /* ---- links: payment, social, contact, order button ---- */
  function applyLinks(d) {
    var L = d && d.links;
    if (!L) return;
    var str = function (v) { return String(v == null ? '' : v).trim(); };
    var digits = function (v) { return String(v == null ? '' : v).replace(/[^\d+]/g, ''); };
    /* EG phone helpers: display as 0101 046 4062, links always use the international number */
    var localEG = function (v) {
      var d = String(v == null ? '' : v).replace(/\D/g, '');
      if (!d) return '';
      if (d.indexOf('00') === 0) d = d.slice(2);
      if (d.indexOf('20') === 0 && d.length > 11) d = '0' + d.slice(2);
      if (d.length === 10 && d.charAt(0) !== '0') d = '0' + d;
      return d;
    };
    var fmtPhone = function (v) {
      var d = localEG(v);
      if (!d) return '';
      return d.length === 11 ? d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7) : d;
    };
    var intlPhone = function (v) {
      var d = localEG(v);
      if (!d) return '';
      return d.charAt(0) === '0' ? '20' + d.slice(1) : d;
    };
    var waLink = function (v) { return 'https://wa.me/' + intlPhone(v); };
    var isUrl = function (v) { return /^https?:\/\/[^\s]+\.[^\s]+/i.test(str(v)); };
    var hide = function (el) { if (el) el.style.display = 'none'; };
    var show = function (el) { if (el) el.style.display = ''; };

    /* social icons, matched by their arabic aria-label */
    var soc = document.querySelector('.soc');
    if (soc) {
      var byLabel = {
        'فيسبوك': str(L.facebook), 'انستجرام': str(L.instagram), 'تيك توك': str(L.tiktok),
        'واتساب': str(L.whatsapp) ? waLink(L.whatsapp) : ''
      };
      Array.prototype.forEach.call(soc.querySelectorAll('a'), function (a) {
        var label = (a.getAttribute('aria-label') || '').trim();
        if (!(label in byLabel)) return;
        var v = byLabel[label];
        if (!v) { hide(a); return; }
        a.setAttribute('href', v);
        show(a);
      });
    }

    /* address + hours rows, matched by their label */
    var setRow = function (label, value, hideWhenEmpty) {
      var rows = document.querySelectorAll('#loc > a.row, #loc > div.row');
      Array.prototype.forEach.call(rows, function (row) {
        var k = row.querySelector('.k');
        if (!k || k.textContent.trim() !== label) return;
        var v = str(value);
        if (!v && hideWhenEmpty) { hide(row); return; }
        var span = row.querySelector('span:last-child');
        if (span && v) span.textContent = v;
        show(row);
      });
    };
    setRow('العنوان', L.address, true);
    setRow('المواعيد', L.hours, true);

    /* phone */
    Array.prototype.forEach.call(document.querySelectorAll('#loc a[href^="tel:"]'), function (tel) {
      if (!str(L.phone)) { hide(tel); return; }
      tel.setAttribute('href', 'tel:+' + intlPhone(L.phone));
      var ts = tel.querySelector('span:last-child');
      if (ts) ts.textContent = fmtPhone(L.phone);
      show(tel);
    });

    /* whatsapp: the contact row and the button next to the map */
    Array.prototype.forEach.call(document.querySelectorAll('#loc a[href*="wa.me"]'), function (wa) {
      if (!str(L.whatsapp)) { hide(wa); return; }
      wa.setAttribute('href', waLink(L.whatsapp));
      var ws = wa.querySelector('span:last-child');
      if (ws && ws.textContent && /\d/.test(ws.textContent)) ws.textContent = fmtPhone(L.whatsapp);
      show(wa);
    });

    /* maps: address row, map tile, open-in-maps button, rating link */
    var maps = str(L.maps);
    ['#loc a.row[href*="google.com/maps"]', '#loc a.map', '#loc .acts a[href*="google.com/maps"]'].forEach(function (sel) {
      Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) {
        if (!maps) { hide(el); return; }
        el.setAttribute('href', maps); show(el);
      });
    });
    var rate = document.querySelector('.rate');
    if (rate && maps) rate.setAttribute('href', maps);

    /* the CTA «اطلب واحد لمكانك» is fixed in the page: never hidden, never edited from the dashboard */

    /* payment: InstaPay + wallet, shown as extra rows under the contact block */
    var loc = document.getElementById('loc');
    var old = document.getElementById('wcPay');
    if (old) old.parentNode.removeChild(old);
    var pay = [];
    if (str(L.instapay)) pay.push({ k: 'إنستاباي', v: str(L.instapay) });
    if (str(L.wallet)) pay.push({ k: 'محفظة الموبايل', v: str(L.wallet) });
    if (loc && pay.length) {
      var wrap = document.createElement('div');
      wrap.id = 'wcPay';
      wrap.style.display = 'contents';
      pay.forEach(function (r) {
        var el = document.createElement(isUrl(r.v) ? 'a' : 'div');
        el.className = 'row';
        if (isUrl(r.v)) { el.href = r.v; el.target = '_blank'; el.rel = 'noopener'; }
        var k = document.createElement('span'); k.className = 'k'; k.textContent = r.k;
        var v = document.createElement('span'); v.dir = 'ltr'; v.textContent = r.v;
        el.appendChild(k); el.appendChild(v);
        wrap.appendChild(el);
      });
      var anchor = loc.querySelector('a.map') || loc.querySelector('.acts') || null;
      if (anchor && anchor.parentNode === loc) loc.insertBefore(wrap, anchor);
      else loc.appendChild(wrap);
    }

    /* older layout: pay button + sheet rows */
    var pms = document.querySelectorAll('#sheet a.pm');
    var fill = function (el, value) {
      if (!el) return;
      var v = str(value);
      if (!v) { hide(el); return; }
      show(el);
      if (isUrl(v)) { el.setAttribute('href', v); el.style.cursor = ''; }
      else {
        el.removeAttribute('href');
        el.style.cursor = 'default';
        var hint = el.querySelector('i');
        if (hint) hint.textContent = v;
      }
    };
    if (pms[0]) fill(pms[0], L.instapay);
    if (pms[1]) fill(pms[1], L.wallet);
    var payBtn = document.getElementById('payBtn');
    if (payBtn && !(str(L.instapay) || str(L.wallet))) hide(payBtn);
  }

  /* ---- demo wording out, and no dead pay button ---- */
  function tidy(L) {
    var onote = document.querySelector('#offers .onote');
    if (onote && /تجريب/.test(onote.textContent || '')) onote.remove();
    var note = document.querySelector('#sheet .note');
    if (note && /تجريب/.test(note.textContent || '')) note.remove();
    var f = document.querySelector('footer');
    if (f && /صفحة تجريبية/.test(f.textContent || '')) {
      f.innerHTML = f.innerHTML.replace(/صفحة\s*تجريبية\s*·?\s*/, '');
    }
    if (L) {
      var hasPay = String(L.instapay || '').trim() || String(L.wallet || '').trim();
      if (!hasPay) {
        var b = document.getElementById('payBtn');
        if (b) b.style.display = 'none';
      }
    }
  }

  function boot() {
    try { tidy(null); } catch (e) {}
    var url = SB_URL + '/rest/v1/wedcafe_menu?slug=eq.' + SLUG + '&select=data';
    fetch(url, { headers: { apikey: SB_KEY, Accept: 'application/json' }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (rows) {
        if (!rows || !rows.length || !rows[0] || !rows[0].data) return;
        try { renderMenu(rows[0].data); } catch (e) {}
        try { renderOffers(rows[0].data); } catch (e) {}
        try { applyLinks(rows[0].data); } catch (e) {}
        try { tidy(rows[0].data); } catch (e) {}
      })
      .catch(function () { /* keep the static page */ });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
