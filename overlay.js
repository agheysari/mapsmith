/* Mapsmith: KML and KMZ files shown over the map, with a tree of their folders and placemarks to show or hide.
   Files are read in the browser and never uploaded. KMZ is unzipped with the browser's DecompressionStream.
   Loaded files and their tree state are kept in IndexedDB, so they come back after a reload.
   Ticked items can also be drawn into exports with draw(). Load after Leaflet; call mapsmithOverlay(map, element). */
function mapsmithOverlay(map, mount) {
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- KMZ: a zip with doc.kml and its icons ---------- */
  async function inflate(u8) {
    const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  function unzip(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf), dec = new TextDecoder();
    let e = u8.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('not a KMZ (zip) file');
    const files = {};
    for (let i = 0, p = dv.getUint32(e + 16, true), n = dv.getUint16(e + 10, true); i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('the KMZ file is damaged');
      const meth = dv.getUint16(p + 10, true), size = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true);
      const name = dec.decode(u8.subarray(p + 46, p + 46 + nl)), lo = dv.getUint32(p + 42, true);
      p += 46 + nl + dv.getUint16(p + 30, true) + dv.getUint16(p + 32, true);
      if (name.endsWith('/')) continue;
      const start = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
      files[name] = { meth, d: u8.subarray(start, start + size) };
    }
    return {
      names: Object.keys(files),
      async get(name) {
        const f = files[name];
        if (!f) return null;
        if (f.meth === 0) return f.d;
        if (f.meth === 8) return inflate(f.d);
        throw new Error('unsupported compression in the KMZ');
      }
    };
  }

  /* ---------- KML reading helpers (namespace-blind) ---------- */
  const kids = (el, n) => el ? [...el.children].filter(c => c.localName === n) : [];
  const kid = (el, n) => el ? [...el.children].find(c => c.localName === n) : null;
  const txt = (el, n) => { const k = kid(el, n); return k ? k.textContent.trim() : ''; };
  const all = (el, n) => [...el.getElementsByTagNameNS('*', n)];
  const kcol = s => {   // KML colour aabbggrr -> css colour and opacity
    s = (s || '').trim().replace(/^#/, '');
    if (!/^[0-9a-f]{8}$/i.test(s)) return null;
    return { c: '#' + s.slice(6, 8) + s.slice(4, 6) + s.slice(2, 4), o: parseInt(s.slice(0, 2), 16) / 255 };
  };
  const coords = el => (el ? el.textContent.trim() : '').split(/\s+/).map(t => t.split(',').map(Number))
    .filter(p => p.length >= 2 && isFinite(p[0]) && isFinite(p[1])).map(p => [p[1], p[0]]);

  /* Description HTML comes from the file: keep plain formatting tags only, no scripts, styles or event handlers. */
  const OK = new Set(['A', 'B', 'I', 'U', 'EM', 'STRONG', 'BR', 'P', 'DIV', 'SPAN', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH',
    'UL', 'OL', 'LI', 'H1', 'H2', 'H3', 'H4', 'HR', 'SMALL', 'IMG', 'FONT', 'CENTER']);
  const DROP = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'SELECT', 'LINK', 'META', 'SVG', 'MATH']);
  function clean(html) {
    const root = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html').body.firstChild;
    (function walk(el) {
      for (const c of [...el.children]) {
        if (DROP.has(c.tagName)) { c.remove(); continue; }
        if (!OK.has(c.tagName)) { walk(c); c.replaceWith(...c.childNodes); continue; }
        for (const a of [...c.attributes]) {
          const v = a.value.trim(), n = a.name.toLowerCase();
          const keep = (n === 'href' && /^(https?:|mailto:)/i.test(v)) || (n === 'src' && c.tagName === 'IMG' && /^https?:/i.test(v)) ||
            ['colspan', 'rowspan', 'align', 'width', 'height', 'alt'].includes(n);
          if (!keep) c.removeAttribute(a.name);
        }
        if (c.tagName === 'A') { c.target = '_blank'; c.rel = 'noopener noreferrer'; }
        walk(c);
      }
    })(root);
    return root.innerHTML;
  }

  /* ---------- styles ---------- */
  function readStyle(st) {
    const o = {};
    const is = kid(st, 'IconStyle'), ls = kid(st, 'LineStyle'), ps = kid(st, 'PolyStyle');
    if (is) {
      const ic = kid(is, 'Icon'), hs = kid(is, 'hotSpot');
      if (ic && txt(ic, 'href')) o.href = txt(ic, 'href');
      if (txt(is, 'scale')) o.scale = +txt(is, 'scale');
      if (kcol(txt(is, 'color'))) o.icol = kcol(txt(is, 'color'));
      if (hs) o.hot = { x: +hs.getAttribute('x'), y: +hs.getAttribute('y'), xu: hs.getAttribute('xunits'), yu: hs.getAttribute('yunits') };
    }
    if (ls) { if (kcol(txt(ls, 'color'))) o.lcol = kcol(txt(ls, 'color')); if (txt(ls, 'width')) o.lw = +txt(ls, 'width'); }
    if (ps) { if (kcol(txt(ps, 'color'))) o.pcol = kcol(txt(ps, 'color')); if (txt(ps, 'fill')) o.fill = txt(ps, 'fill') !== '0'; if (txt(ps, 'outline')) o.outline = txt(ps, 'outline') !== '0'; }
    return o;
  }
  function styleTable(doc) {
    const T = {};
    for (const s of all(doc, 'Style')) if (s.getAttribute('id')) T['#' + s.getAttribute('id')] = readStyle(s);
    for (const m of all(doc, 'StyleMap')) {
      const id = m.getAttribute('id');
      if (!id) continue;
      const pair = kids(m, 'Pair').find(p => txt(p, 'key') === 'normal') || kids(m, 'Pair')[0];
      if (pair) T['#' + id] = { link: txt(pair, 'styleUrl'), inline: kid(pair, 'Style') ? readStyle(kid(pair, 'Style')) : null };
    }
    const resolve = (u, depth = 0) => {
      const s = T[u];
      if (!s || depth > 4) return {};
      return s.link !== undefined ? Object.assign({}, resolve(s.link, depth + 1), s.inline || {}) : s;
    };
    return el => {
      const u = txt(el, 'styleUrl'), inl = kid(el, 'Style');
      return Object.assign({}, u ? resolve(u.slice(u.indexOf('#'))) : {}, inl ? readStyle(inl) : {});
    };
  }

  /* ---------- one file -> tree of nodes with Leaflet layers ---------- */
  const pane = map.createPane('kml');
  pane.style.zIndex = 440;   // above tiles, below the sheet/area outline and its handles
  const ICON = 24;           // icon size at KML scale 1, in screen pixels

  async function build(name, bytes) {
    let kmlText, zip = null;
    const u8 = new Uint8Array(bytes);
    if (u8[0] === 0x50 && u8[1] === 0x4b) {
      zip = unzip(bytes);
      const main = zip.names.find(n => n.toLowerCase() === 'doc.kml') || zip.names.find(n => /\.kml$/i.test(n) && !n.includes('/')) || zip.names.find(n => /\.kml$/i.test(n));
      if (!main) throw new Error('no KML inside the KMZ');
      kmlText = new TextDecoder().decode(await zip.get(main));
    } else kmlText = new TextDecoder().decode(u8);
    const doc = new DOMParser().parseFromString(kmlText, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length || doc.documentElement.localName !== 'kml') throw new Error('not a readable KML file');

    const urls = [], iconCache = {};
    async function iconUrl(href) {
      if (!href) return null;
      if (/^https?:\/\//i.test(href)) return href;
      if (!zip) return null;
      const path = href.replace(/^\.\//, '');
      if (!(path in iconCache)) {
        const b = await zip.get(path).catch(() => null);
        iconCache[path] = b ? URL.createObjectURL(new Blob([b], { type: /\.svg$/i.test(path) ? 'image/svg+xml' : 'image/' + (path.split('.').pop() || 'png').toLowerCase() })) : null;
        if (iconCache[path]) urls.push(iconCache[path]);
      }
      return iconCache[path];
    }

    const styleOf = styleTable(doc);
    const stats = { pt: 0, ln: 0, pg: 0, go: 0, skip: 0 };

    async function geomLayers(g, st, out) {
      const n = g.localName;
      if (n === 'Point') {
        const ll = coords(kid(g, 'coordinates'))[0];
        if (!ll) return;
        const sc = st.scale ?? 1, url = await iconUrl(st.href);
        if (url && sc > 0) {
          const s = Math.max(6, Math.round(ICON * sc)), h = st.hot;
          let ax = s / 2, ay = s / 2;
          if (h) {
            ax = h.xu === 'pixels' ? h.x * s / 32 : h.xu === 'insetPixels' ? s - h.x * s / 32 : h.x * s;
            ay = h.yu === 'pixels' ? s - h.y * s / 32 : h.yu === 'insetPixels' ? h.y * s / 32 : s - h.y * s;
          }
          out.push(L.marker(ll, { pane: 'kml', icon: L.icon({ iconUrl: url, iconSize: [s, s], iconAnchor: [ax, ay], popupAnchor: [0, -s / 2], tooltipAnchor: [s / 2, 0] }) }));
        } else {
          const c = st.icol || { c: '#e53935', o: 1 };
          out.push(L.circleMarker(ll, { pane: 'kml', radius: 6 * (sc || 1), color: '#fff', weight: 2, fillColor: c.c, fillOpacity: c.o || 1 }));
        }
        stats.pt++;
      } else if (n === 'LineString' || n === 'LinearRing') {
        const c = st.lcol || { c: '#e53935', o: 1 };
        out.push(L.polyline(coords(kid(g, 'coordinates')), { pane: 'kml', color: c.c, opacity: c.o, weight: st.lw || 3 }));
        stats.ln++;
      } else if (n === 'Track') {
        const pts = kids(g, 'coord').map(c => c.textContent.trim().split(/\s+/).map(Number)).filter(p => p.length >= 2).map(p => [p[1], p[0]]);
        const c = st.lcol || { c: '#e53935', o: 1 };
        out.push(L.polyline(pts, { pane: 'kml', color: c.c, opacity: c.o, weight: st.lw || 3 }));
        stats.ln++;
      } else if (n === 'Polygon') {
        const ring = b => coords(kid(kid(b, 'LinearRing'), 'coordinates'));
        const rings = [ring(kid(g, 'outerBoundaryIs')), ...kids(g, 'innerBoundaryIs').map(ring)];
        const lc = st.lcol || { c: '#e53935', o: 1 }, pc = st.pcol || { c: lc.c, o: 0.25 };
        out.push(L.polygon(rings, { pane: 'kml', color: lc.c, opacity: st.outline === false ? 0 : lc.o, weight: st.lw || 2,
          fillColor: pc.c, fillOpacity: st.fill === false ? 0 : pc.o }));
        stats.pg++;
      } else if (n === 'MultiGeometry' || n === 'MultiTrack') {
        for (const c of [...g.children]) await geomLayers(c, st, out);
      }
    }

    let uid = 0;
    async function node(el, path) {
      const n = el.localName, name = txt(el, 'name');
      const vis = txt(el, 'visibility') !== '0';
      if (n === 'Folder' || n === 'Document') {
        const kidsOut = [];
        let i = 0;
        for (const c of [...el.children]) {
          if (!['Folder', 'Document', 'Placemark', 'GroundOverlay'].includes(c.localName)) {
            if (['NetworkLink', 'ScreenOverlay', 'PhotoOverlay'].includes(c.localName)) stats.skip++;
            continue;
          }
          const k = await node(c, path + '.' + i++);
          if (k) kidsOut.push(k);
        }
        if (!vis) (function off(k) { k.on = false; (k.kids || []).forEach(off); })({ kids: kidsOut });
        return { id: uid++, path, kind: 'folder', name: name || (n === 'Document' ? 'Document' : 'Folder'), kids: kidsOut, open: txt(el, 'open') === '1' };
      }
      if (n === 'Placemark') {
        const st = styleOf(el), out = [];
        for (const g of [...el.children]) await geomLayers(g, st, out);
        if (!out.length) return null;
        const layer = out.length === 1 ? out[0] : L.featureGroup(out);
        let body = txt(el, 'description');
        if (body) body = clean(body);
        else {
          const rows = [...all(el, 'Data').map(d => [d.getAttribute('name'), txt(d, 'value')]), ...all(el, 'SimpleData').map(d => [d.getAttribute('name'), d.textContent.trim()])]
            .filter(r => r[1]);
          if (rows.length) body = '<table>' + rows.map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v)}</td></tr>`).join('') + '</table>';
        }
        const nm = name || 'Placemark';
        layer.bindPopup(`<div class="kpop"><b>${esc(nm)}</b>${body ? '<div>' + body + '</div>' : ''}</div>`, { maxWidth: 360, maxHeight: 320 });
        if (name) layer.bindTooltip(esc(name), { direction: 'right', className: 'ktip' });
        const swatch = st.href ? await iconUrl(st.href) : null;
        const kind = out.some(l => l instanceof L.Marker || l instanceof L.CircleMarker) ? 'pt' : 'ln';
        return { id: uid++, path, kind: 'pm', name: nm, layer, on: vis, swatch, col: (st.lcol || st.icol || {}).c || '#e53935', gk: kind };
      }
      if (n === 'GroundOverlay') {
        const box = kid(el, 'LatLonBox'), url = await iconUrl(txt(kid(el, 'Icon'), 'href'));
        if (!box || !url) { stats.skip++; return null; }
        const c = kcol(txt(el, 'color'));
        const layer = L.imageOverlay(url, [[+txt(box, 'south'), +txt(box, 'west')], [+txt(box, 'north'), +txt(box, 'east')]], { pane: 'kml', opacity: c ? c.o : 1 });
        if (+txt(box, 'rotation')) stats.rot = true;
        stats.go++;
        return { id: uid++, path, kind: 'pm', name: name || 'Image overlay', layer, on: vis, col: '#888', gk: 'img' };
      }
      return null;
    }

    const top = kid(doc.documentElement, 'Document') || kid(doc.documentElement, 'Folder') || doc.documentElement;
    let root;
    if (top === doc.documentElement) {   // a bare <kml><Placemark>
      const p = kid(top, 'Placemark') && await node(kid(top, 'Placemark'), '0');
      root = { id: uid++, path: '', kind: 'folder', name: name, kids: p ? [p] : [], open: true };
    } else {
      root = await node(top, '');
      if (!txt(top, 'name')) root.name = name;
    }
    root.kind = 'root';
    root.file = name;
    root.open = true;
    root.urls = urls;
    root.stats = stats;
    return root;
  }

  /* ---------- tree logic ---------- */
  const leaves = n => n.kind === 'pm' ? [n] : (n.kids || []).flatMap(leaves);
  const walk = (n, f) => { f(n); (n.kids || []).forEach(k => walk(k, f)); };
  function setLeaf(l, on) {
    l.on = on;
    if (on) l.layer.addTo(map); else map.removeLayer(l.layer);
  }
  function boundsOf(n) {
    const b = L.latLngBounds([]);
    for (const l of leaves(n)) {
      const ly = l.layer;
      if (ly.getBounds) b.extend(ly.getBounds()); else if (ly.getLatLng) b.extend(ly.getLatLng());
    }
    return b;
  }
  function zoomTo(n) {
    if (n.kind === 'pm' && n.layer.getLatLng) { map.setView(n.layer.getLatLng(), Math.max(map.getZoom(), 13)); return; }
    const b = boundsOf(n);
    if (b.isValid()) map.fitBounds(b, { padding: [40, 40], maxZoom: 15 });
  }

  /* ---------- UI ---------- */
  const css = document.createElement('style');
  css.textContent = `
.kml-drop{border:1px dashed var(--rule);border-radius:8px;padding:10px 12px;margin-top:8px;font-size:14px;color:var(--mut);display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center}
.kml-drop.over{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 10%,transparent)}
.kml-drop label.fb{display:inline-flex}
.kml-drop input[type=file]{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
.kml-drop .fbtn{font-weight:600;font-size:15px;min-height:44px;padding:8px 14px;border-radius:6px;border:1px solid var(--rule);background:var(--field);color:var(--ink);cursor:pointer;display:inline-flex;align-items:center}
.kml-drop input[type=file]:focus-visible+.fbtn{outline:2px solid var(--acc);outline-offset:1px}
.ktree,.ktree ul{list-style:none;margin:0;padding:0}
.ktree ul{padding-left:20px}
.ktree{margin-top:10px;font-size:14px}
.ktree>li{border:1px solid var(--rule);border-radius:8px;padding:4px 6px;margin-top:8px}
.kr{display:flex;align-items:center;gap:6px;min-height:32px}
.kr input{width:18px;height:18px;min-height:0;margin:0;padding:0;accent-color:var(--acc);flex:none}
.kr .tw{all:unset;box-sizing:border-box;width:22px;height:28px;flex:none;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;border-radius:4px;color:var(--mut)}
.kr .tw::before{content:"";width:6px;height:6px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(-45deg);transition:transform .15s}
.kr .tw[aria-expanded=true]::before{transform:rotate(45deg)}
.kr .tw.leaf{visibility:hidden}
.kr .tw:focus-visible,.kr .kn:focus-visible{outline:2px solid var(--acc)}
.kr .kn{all:unset;cursor:pointer;flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-radius:3px;padding:2px 0}
.kr .kn:hover{color:var(--acc);text-decoration:underline}
.kr .kc{color:var(--mut);font-size:12px;font-variant-numeric:tabular-nums;flex:none}
.kr .ks{width:16px;height:16px;flex:none;display:inline-block;object-fit:contain}
.kr .ks.ln{height:4px;border-radius:2px}
.kr .kx{min-height:30px;padding:2px 9px;font-size:13px;flex:none}
.ktree>li>.kr .kn{font-weight:700}
.kpop table{border-collapse:collapse;font-size:12px}.kpop td{padding:1px 6px 1px 0;vertical-align:top}.kpop>div{margin-top:4px;max-width:340px;overflow-wrap:anywhere}
.ktip{font:600 12px Overpass,system-ui,sans-serif}
.leaflet-container .ktip.perm{background:rgba(255,255,255,.85);border:0;box-shadow:none;padding:0 4px;color:#13242e}
.leaflet-container .ktip.perm::before{display:none}`;
  document.head.appendChild(css);

  mount.innerHTML = `
<p class="read" style="margin-top:0">Show KML or KMZ files (e.g., from Google Earth) over the map. Tick folders and places to show or hide them; click a name to zoom to it. Ticked items are drawn into exports too. Files stay in this browser.</p>
<div class="kml-drop" id="kmlDrop"><label class="fb"><input type="file" id="kmlFile" accept=".kml,.kmz,application/vnd.google-earth.kml+xml,application/vnd.google-earth.kmz" multiple><span class="fbtn">Open KML/KMZ…</span></label><span>or drop files here or on the map</span></div>
<div class="row" style="margin-top:6px"><label class="chk"><input type="checkbox" id="kmlNames"> Names next to points</label><label class="chk"><input type="checkbox" id="kmlOut"> Draw in exports</label></div>
<p class="read num" id="kmlStatus" role="status"></p>
<ul class="ktree" id="kmlTree"></ul>`;
  const $ = id => mount.querySelector('#' + id);
  const files = [];   // {key, root}

  function syncChecks(n) {   // folder checkboxes: checked if all, mixed if some
    if (n.kind === 'pm') return n.on ? 1 : 0;
    const v = (n.kids || []).map(syncChecks), on = v.filter(x => x === 1).length, some = v.some(x => x > 0);
    const st = !v.length ? 0 : on === v.length ? 1 : some ? 0.5 : 0;
    if (n.cb) { n.cb.checked = st === 1; n.cb.indeterminate = st === 0.5; }
    return st;
  }
  function syncLeafBoxes(n) { walk(n, k => { if (k.kind === 'pm' && k.cb) k.cb.checked = k.on; }); syncChecks(n); }

  function row(n, f) {
    const li = document.createElement('li'), r = document.createElement('div');
    r.className = 'kr';
    const tw = document.createElement('button');
    tw.type = 'button';
    tw.className = 'tw' + (n.kind === 'pm' || !(n.kids || []).length ? ' leaf' : '');
    tw.setAttribute('aria-label', 'Expand or collapse ' + n.name);
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.setAttribute('aria-label', 'Show ' + n.name);
    n.cb = cb;
    r.append(tw, cb);
    if (n.kind === 'pm') {
      if (n.swatch) { const im = document.createElement('img'); im.className = 'ks'; im.src = n.swatch; im.alt = ''; r.append(im); }
      else { const s = document.createElement('span'); s.className = 'ks' + (n.gk === 'ln' ? ' ln' : ''); s.style.background = n.col; if (n.gk !== 'ln') s.style.borderRadius = '50%'; r.append(s); }
    }
    const kn = document.createElement('button');
    kn.type = 'button';
    kn.className = 'kn';
    kn.textContent = n.name;
    kn.title = 'Zoom to ' + n.name;
    r.append(kn);
    if (n.kind !== 'pm') { const c = document.createElement('span'); c.className = 'kc'; c.textContent = leaves(n).length; r.append(c); }
    if (n.kind === 'root') {
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'kx'; x.textContent = 'Remove'; x.title = 'Remove this file from the map';
      x.addEventListener('click', () => remove(f));
      r.append(x);
    }
    li.append(r);
    let ul = null;
    const setOpen = o => {
      n.open = o;
      tw.setAttribute('aria-expanded', String(o));
      if (o && !ul) { ul = document.createElement('ul'); n.kids.forEach(k => ul.append(row(k, f))); li.append(ul); syncLeafBoxes(n); }
      if (ul) ul.hidden = !o;
    };
    if (n.kind !== 'pm' && n.kids.length) {
      tw.addEventListener('click', () => { setOpen(!n.open); persist(f); });
      setOpen(!!n.open);
    }
    cb.addEventListener('change', () => {
      for (const l of leaves(n)) setLeaf(l, cb.checked);
      syncLeafBoxes(f.root);
      persist(f);
    });
    kn.addEventListener('click', () => {
      if (n.kind === 'pm') {
        if (!n.on) { setLeaf(n, true); syncLeafBoxes(f.root); persist(f); }
        zoomTo(n);
        n.layer.openPopup?.();
        if (n.layer.getLayers) n.layer.getLayers()[0]?.openPopup?.();
      } else zoomTo(n);
    });
    return li;
  }

  function render() {
    const t = $('kmlTree');
    t.innerHTML = '';
    for (const f of files) { t.append(row(f.root, f)); syncChecks(f.root); }
    const n = files.reduce((a, f) => a + leaves(f.root).length, 0);
    if (!files.length) $('kmlStatus').textContent = '';
  }
  function labels() {
    const on = $('kmlNames').checked;
    for (const f of files) for (const l of leaves(f.root)) {
      const ly = l.layer, tt = ly.getTooltip?.();
      if (!tt || !(ly.getLatLng)) continue;
      const content = tt.getContent();
      ly.unbindTooltip();
      ly.bindTooltip(content, on ? { permanent: true, direction: 'right', className: 'ktip perm', offset: [2, 0] } : { direction: 'right', className: 'ktip' });
      if (on && l.on && map.hasLayer(ly)) ly.openTooltip();
    }
    try { localStorage.setItem('mapsmith.kml.names', on ? '1' : ''); } catch (e) { }
  }

  /* ---------- keeping files between visits (IndexedDB) ---------- */
  const DB = new Promise(res => {
    try {
      const r = indexedDB.open('mapsmith', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('overlays', { keyPath: 'key', autoIncrement: true });
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
    } catch (e) { res(null); }
  });
  const tx = async (mode, fn) => {
    const db = await DB;
    if (!db) return null;
    return new Promise(res => {
      const t = db.transaction('overlays', mode), st = t.objectStore('overlays'), rq = fn(st);
      t.oncomplete = () => res(rq && rq.result);
      t.onerror = () => res(null);
    });
  };
  const timers = {};
  function persist(f) {
    clearTimeout(timers[f.key]);
    timers[f.key] = setTimeout(() => {
      const off = [], open = [];
      walk(f.root, n => { if (n.kind === 'pm' && !n.on) off.push(n.path); if (n.kind !== 'pm' && n.open) open.push(n.path); });
      tx('readwrite', st => { const g = st.get(f.key); g.onsuccess = () => { if (g.result) st.put(Object.assign(g.result, { off, open })); }; return g; });
    }, 300);
  }

  async function add(name, bytes, rec) {
    const root = await build(name, bytes);
    if (rec) {   // restore saved tree state
      const off = new Set(rec.off || []), open = new Set(rec.open || []);
      walk(root, n => { if (n.kind === 'pm') n.on = !off.has(n.path); else if (n.kind !== 'root') n.open = open.has(n.path); });
    }
    for (const l of leaves(root)) if (l.on) l.layer.addTo(map);
    const key = rec ? rec.key : await tx('readwrite', st => st.add({ name, bytes, off: [], open: [] }));
    const f = { key, root };
    files.push(f);
    if (!rec) persist(f);   // save the file's own starting state (folders hidden or open in the KML)
    render();
    if ($('kmlNames').checked) labels();
    const s = root.stats, parts = [];
    if (s.pt) parts.push(s.pt + ' point' + (s.pt > 1 ? 's' : ''));
    if (s.ln) parts.push(s.ln + ' line' + (s.ln > 1 ? 's' : ''));
    if (s.pg) parts.push(s.pg + ' area' + (s.pg > 1 ? 's' : ''));
    if (s.go) parts.push(s.go + ' image overlay' + (s.go > 1 ? 's' : ''));
    let msg = `${name}: ${parts.join(', ') || 'nothing to show'}.`;
    if (s.skip) msg += ` ${s.skip} item${s.skip > 1 ? 's' : ''} (network links, screen or photo overlays) not shown.`;
    if (s.rot) msg += ' Rotated image overlays are shown unrotated.';
    $('kmlStatus').textContent = msg;
    return f;
  }
  function remove(f) {
    for (const l of leaves(f.root)) map.removeLayer(l.layer);
    f.root.urls.forEach(u => URL.revokeObjectURL(u));
    files.splice(files.indexOf(f), 1);
    tx('readwrite', st => st.delete(f.key));
    render();
    $('kmlStatus').textContent = '';
  }

  async function openFiles(list) {
    for (const file of [...list]) {
      if (!/\.(kml|kmz)$/i.test(file.name)) { $('kmlStatus').textContent = `${file.name}: only .kml and .kmz files can be shown.`; continue; }
      try {
        const f = await add(file.name, await file.arrayBuffer());
        zoomTo(f.root);
      } catch (e) {
        $('kmlStatus').innerHTML = `<span class="warn">${esc(file.name)}: ${esc(e.message)}</span>`;
      }
    }
  }
  $('kmlFile').addEventListener('change', e => { openFiles(e.target.files); e.target.value = ''; });
  $('kmlNames').checked = (() => { try { return !!localStorage.getItem('mapsmith.kml.names'); } catch (e) { return false; } })();
  $('kmlNames').addEventListener('change', labels);
  $('kmlOut').checked = (() => { try { return localStorage.getItem('mapsmith.kml.export') !== '0'; } catch (e) { return true; } })();
  $('kmlOut').addEventListener('change', () => { try { localStorage.setItem('mapsmith.kml.export', $('kmlOut').checked ? '1' : '0'); } catch (e) { } });
  const drop = $('kmlDrop');
  for (const el of [drop, map.getContainer()]) {
    el.addEventListener('dragover', e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); drop.classList.add('over'); } });
    el.addEventListener('dragleave', () => drop.classList.remove('over'));
    el.addEventListener('drop', e => { if (!e.dataTransfer.files.length) return; e.preventDefault(); drop.classList.remove('over'); openFiles(e.dataTransfer.files); });
  }

  // files from earlier visits
  tx('readonly', st => st.getAll()).then(async recs => {
    for (const rec of recs || []) {
      try { await add(rec.name, rec.bytes, rec); }
      catch (e) { $('kmlStatus').innerHTML = `<span class="warn">${esc(rec.name)}: ${esc(e.message)}</span>`; }
    }
    if (files.length) $('kmlStatus').textContent = files.length === 1 ? 'Restored ' + files[0].root.file + ' from your last visit.' : `Restored ${files.length} files from your last visit.`;
  });

  /* ---------- drawing ticked items into an export canvas ----------
     proj(lat, lon) gives canvas pixels; k is canvas pixels per screen pixel (e.g., dpi / 96).
     Order: image overlays, areas, lines, points, then names. Parts well outside the canvas are skipped. */
  const imgs = {};
  const loadImg = url => imgs[url] || (imgs[url] = new Promise(res => {
    const im = new Image();
    if (!url.startsWith('blob:')) im.crossOrigin = 'anonymous';   // an icon from a server without CORS falls back to a dot, so the canvas stays exportable
    im.onload = () => res(im); im.onerror = () => res(null); im.src = url;
  }));
  const flat = a => !a.length ? [] : a[0] instanceof L.LatLng ? [a] : a.flatMap(flat);
  async function draw(ctx, proj, k = 1) {
    if (!$('kmlOut').checked) return 0;
    const parts = [];
    for (const f of files) for (const l of leaves(f.root)) if (l.on) (function add(ly) { if (ly instanceof L.LayerGroup) ly.eachLayer(add); else parts.push(ly); })(l.layer);
    if (!parts.length) return 0;
    const W = ctx.canvas.width, H = ctx.canvas.height, m = 80 * k, P = ll => proj(ll.lat, ll.lng);
    const near = b => {
      const c = [b.getNorthWest(), b.getNorthEast(), b.getSouthWest(), b.getSouthEast()].map(P), xs = c.map(p => p[0]), ys = c.map(p => p[1]);
      return Math.max(...xs) >= -m && Math.min(...xs) <= W + m && Math.max(...ys) >= -m && Math.min(...ys) <= H + m;
    };
    const ptNear = ll => { const p = P(ll); return p[0] >= -m && p[0] <= W + m && p[1] >= -m && p[1] <= H + m; };
    const go = [], pg = [], ln = [], pt = [];
    for (const ly of parts) {
      if (ly instanceof L.ImageOverlay) { if (near(ly.getBounds())) go.push(ly); }
      else if (ly instanceof L.Marker || ly instanceof L.CircleMarker) { if (ptNear(ly.getLatLng())) pt.push(ly); }
      else if (ly instanceof L.Polyline && ly.getBounds().isValid() && near(ly.getBounds())) (ly instanceof L.Polygon ? pg : ln).push(ly);
    }
    const urls = [...go.map(o => o._url), ...pt.filter(o => o instanceof L.Marker).map(o => o.options.icon.options.iconUrl)];
    const got = {};
    await Promise.all([...new Set(urls)].map(async u => { got[u] = await loadImg(u); }));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const o of go) {
      const im = got[o._url];
      if (!im) continue;
      const b = o.getBounds(), a = P(b.getNorthWest()), e = P(b.getNorthEast()), s = P(b.getSouthWest());
      ctx.save();
      ctx.globalAlpha = o.options.opacity ?? 1;
      ctx.setTransform((e[0] - a[0]) / im.naturalWidth, (e[1] - a[1]) / im.naturalWidth, (s[0] - a[0]) / im.naturalHeight, (s[1] - a[1]) / im.naturalHeight, a[0], a[1]);
      ctx.drawImage(im, 0, 0);
      ctx.restore();
    }
    const path = (rings, close) => {
      ctx.beginPath();
      for (const r of rings) r.forEach((ll, i) => { const p = P(ll); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); if (close && i === r.length - 1) ctx.closePath(); });
    };
    const stroke = o => {
      const q = o.options;
      if (q.stroke === false || !q.weight || !q.opacity) return;
      ctx.globalAlpha = q.opacity; ctx.strokeStyle = q.color; ctx.lineWidth = q.weight * k; ctx.stroke();
    };
    for (const o of pg) {
      const q = o.options;
      path(flat(o.getLatLngs()), true);
      if (q.fill !== false && q.fillOpacity) { ctx.globalAlpha = q.fillOpacity; ctx.fillStyle = q.fillColor || q.color; ctx.fill('evenodd'); }
      stroke(o);
    }
    for (const o of ln) { path(flat(o.getLatLngs()), false); stroke(o); }
    const names = $('kmlNames').checked, lab = [];
    const dot = (p, r, q) => {
      ctx.beginPath(); ctx.arc(p[0], p[1], r * k, 0, 2 * Math.PI);
      ctx.globalAlpha = q.fillOpacity ?? 1; ctx.fillStyle = q.fillColor || q.color; ctx.fill();
      if (q.weight) { ctx.globalAlpha = q.opacity ?? 1; ctx.strokeStyle = q.color; ctx.lineWidth = q.weight * k; ctx.stroke(); }
    };
    for (const o of pt) {
      const p = P(o.getLatLng()), tt = o.getTooltip && o.getTooltip();
      let right;
      if (o instanceof L.Marker) {
        const io = o.options.icon.options, im = got[io.iconUrl], [w, h] = io.iconSize, [ax, ay] = io.iconAnchor;
        if (im) { ctx.globalAlpha = 1; ctx.drawImage(im, p[0] - ax * k, p[1] - ay * k, w * k, h * k); }
        else dot(p, 6, { color: '#fff', weight: 2, fillColor: '#e53935' });
        right = [p[0] + (w - ax + 3) * k, p[1] + (h / 2 - ay) * k];
      } else {
        dot(p, o.options.radius, o.options);
        right = [p[0] + (o.options.radius + 3) * k, p[1]];
      }
      if (names && tt) {
        const t = document.createElement('div');
        t.innerHTML = tt.getContent();
        lab.push([t.textContent, right]);
      }
    }
    if (lab.length) {
      ctx.globalAlpha = 1;
      ctx.font = `600 ${12 * k}px Overpass, system-ui, sans-serif`;
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3 * k; ctx.fillStyle = '#13242e';
      for (const [t, p] of lab) { ctx.strokeText(t, p[0], p[1]); ctx.fillText(t, p[0], p[1]); }
    }
    ctx.restore();
    return parts.length;
  }

  return { files, draw };
}
