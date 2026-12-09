# Roadforge 7.2.0 · diseño de acero de alto contraste (3 temas) + Partidas con mapas, objetivos, edificios y niebla.
# Se aplica sobre las Fuentes de la 7.1.0 (patch_partidas_710.py ya aplicado).
# Uso: python3 patch_720.py <carpeta Fuentes 7.1.0> <carpeta con partidas72.js, design72.css, hangar_vars.css, maps72.cjs, rf-themes-708.css>
import sys, os, re
F, X = sys.argv[1], sys.argv[2]
rd = lambda p: open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8', newline='').write(s)
def rep(s, a, b, n=1):
    c = s.count(a)
    if c != n: raise SystemExit(f'Esperaba {n} y hay {c}: {a[:90]!r}')
    return s.replace(a, b)

# ---------- rf-app.js
p = os.path.join(F, 'rf-app.js'); s = rd(p)
if 'svMapDetail' in s: raise SystemExit('Ya aplicado')
a = s.index('// ------------------------------------------------------------------ PARTIDAS'); b = s.index('async function writeSave()')
s = s[:a] + rd(os.path.join(X, 'partidas72.js')) + s[b:]
s = rep(s, "S.saveBase = structuredClone(S.save); S.saveBackups = null; }", "S.saveBase = structuredClone(S.save); S.saveBackups = null; S.mapInfo = {}; }")
s = rep(s, "hangar: 'Hangar' };", "hangar: 'Hangar acero' };")
s = rep(s, "    case 'sbk-compare': return svCompare(v);\n",
        "    case 'sbk-compare': return svCompare(v);\n"
        "    case 'map-sel': S.mapSel = v; render(); return svLoadMap(v);\n"
        "    case 'map-fogview': S.mapFog = S.mapFog === false; return render();\n"
        "    case 'map-fog': return svClearFog();\n")
s = rep(s, "const bar = el.closest('.rf-smap')?.querySelector('.rf-sbar i');", "const bar = (el.closest('.rf-smap') || el.closest('.rf-plate'))?.querySelector('.rf-sbar i');")
# Biblioteca: el taller con cifras
old = 'm.innerHTML = `<div class="rf-libbar"><label class="rf-search">${ICON.search}<input id="rf-q" value="${esc(S.q)}" placeholder="${L(\'Buscar vehículo, tráiler o nombre interno…  (Ctrl+F)\', \'Search vehicle, trailer or internal name…  (Ctrl+F)\')}" aria-label="${L(\'Buscar\', \'Search\')}"></label></div><div class="rf-title"><div><h1>${esc(catTitle())}</h1><div class="rf-sub">${list.length} ${L(\'elementos editables\', \'editable items\')} · ${L(\'último análisis\', \'last scan\')} ${fmtTime(S.scan.scannedAt)}${S.scanning ? \' · \' + L(\'analizando…\', \'scanning…\') : \'\'}</div></div>` +'
new = 'm.innerHTML = `<div class="rf-lhero"><div><h1>${L(\'El taller\', \'The workshop\')}</h1><div class="rf-sub2">${esc(catTitle())} · ${list.length} ${L(\'editables\', \'editable\')}${S.scanning ? \' · \' + L(\'analizando…\', \'scanning…\') : \'\'}</div></div><label class="rf-search rf-well">${ICON.search}<input id="rf-q" value="${esc(S.q)}" placeholder="${L(\'Buscar vehículo, tráiler o nombre interno…  (Ctrl+F)\', \'Search vehicle, trailer or internal name…  (Ctrl+F)\')}" aria-label="${L(\'Buscar\', \'Search\')}"></label></div>` + libKpis() + `<div class="rf-title rf-chiprow"><div class="rf-sub">${L(\'Último análisis\', \'Last scan\')} ${fmtTime(S.scan.scannedAt)}</div>` +'
s = rep(s, old, new)
s = rep(s, "function card(e) {", r'''function libKpis() {
  const all = libraryEntries().filter(e => !hide(e)), mod = all.filter(e => e.modified || pending(e.id)).length;
  const modsOn = (S.mods?.mods ?? []).filter(m => m.state === 'instalado').length, f = all.length ? mod / all.length : 0;
  const k = (act, v, lab, big, cls, lab2, extra = '') => `<button class="rf-kpi rf-plate${extra ? ' rg' : ''}" data-act="${act}" data-v="${v}"><${extra ? 'div' : 'span'} class="kk"><span class="rf-lab">${esc(lab)}</span><b class="big ${cls}">${esc(big)}</b><span class="rf-lab2">${esc(lab2)}</span></${extra ? 'div' : 'span'}>${extra}</button>`;
  return `<div class="rf-kpis">` + k('cat', 'all', L('Vehículos editables', 'Editable vehicles'), SV_NUM(all.length), 'y', S.scan ? L('Último escaneo ', 'Last scan ') + fmtTime(S.scan.scannedAt) : '') +
    k('go', 'mods', L('Mods activos', 'Active mods'), String(modsOn), '', L('En Mis modificaciones', 'In My modifications')) +
    k('go', 'saves', L('Partidas', 'Save games'), String(S.saves.length), '', L('Detectadas', 'Detected')) +
    k('cat', 'modified', L('Modificados', 'Modified'), String(mod), 'o', L(`De ${all.length} vehículos`, `Of ${all.length} vehicles`), svRing(f, 'var(--y)', L('Modificados', 'Modified'), 'rf-lib-ring')) + `</div>`;
}
function card(e) {''')
s = rep(s, "  V = window.__RFV;\n", "  V = window.__RFV;\n  document.querySelectorAll('style[id^=\"rf-forge-p\"]').forEach(x => x.remove()); // 7.2: el diseño de acero sustituye las capas Precision P1–P5\n")
wr(p, s)

# ---------- rf-themes.css: base 7.0.8 + variables Hangar + diseño 7.2
p = os.path.join(F, 'rf-themes.css')
wr(p, rd(os.path.join(X, 'rf-themes-708.css')).rstrip('\n') + '\n\n' + rd(os.path.join(X, 'hangar_vars.css')).strip() + '\n' + rd(os.path.join(X, 'design72.css')))

# ---------- index.cjs
p = os.path.join(F, 'index.cjs'); s = rd(p)
s = rep(s, "l.ipcMain.handle(`roadcraft:save-folder`,(t,n)=>globalThis.__rfBackups.folder(e,n))",
        "l.ipcMain.handle(`roadcraft:save-folder`,(t,n)=>globalThis.__rfBackups.folder(e,n)),l.ipcMain.handle(`roadcraft:save-map-info`,(t,n)=>globalThis.__rfMaps72.info(e,n)),l.ipcMain.handle(`roadcraft:map-thumbs`,()=>globalThis.__rfMaps72.thumbs(e)),l.ipcMain.handle(`roadcraft:save-clear-fog`,(t,n)=>globalThis.__rfMaps72.clearFog(e,n))")
s = rep(s, "/-antes-restaurar\\.bak$/.test(n)?`restore`:`auto`", "/-antes-restaurar\\.bak$/.test(n)?`restore`:/-antes-niebla\\.bak$/.test(n)?`fog`:`auto`")
s = s.rstrip('\n') + '\n' + rd(os.path.join(X, 'maps72.cjs')).strip() + '\n'
wr(p, s)

# ---------- preload.cjs
p = os.path.join(F, 'preload.cjs'); s = rd(p)
s = rep(s, "showSaveFolder:t=>e.ipcRenderer.invoke(`roadcraft:save-folder`,t)",
        "showSaveFolder:t=>e.ipcRenderer.invoke(`roadcraft:save-folder`,t),getSaveMapInfo:t=>e.ipcRenderer.invoke(`roadcraft:save-map-info`,t),getMapThumbs:()=>e.ipcRenderer.invoke(`roadcraft:map-thumbs`),clearSaveFog:t=>e.ipcRenderer.invoke(`roadcraft:save-clear-fog`,t)")
wr(p, s)

# ---------- reconstruir-asar.cjs: fuentes nuevas
p = os.path.join(F, 'reconstruir-asar.cjs'); s = rd(p)
if 'fonts/oswald-500.woff2' not in s:
    s = rep(s, "if (!assets['hangar-steel.jpg']) { const entry = {}; assets['hangar-steel.jpg'] = entry; entries.push({ relative: '.vite/renderer/main_window/assets/hangar-steel.jpg', entry }); }",
            "const NEW_ASSETS = ['hangar-steel.jpg', 'fonts/oswald-500.woff2', 'fonts/oswald-600.woff2', 'fonts/oswald-700.woff2', 'fonts/barlow-400.woff2', 'fonts/barlow-500.woff2', 'fonts/barlow-600.woff2', 'fonts/barlow-condensed-500.woff2', 'fonts/barlow-condensed-600.woff2', 'fonts/barlow-condensed-700.woff2', 'fonts/OFL-Oswald.txt', 'fonts/OFL-Barlow.txt'];\n"
            "for (const name of NEW_ASSETS) { const parts = name.split('/'); let dir = assets; for (const d of parts.slice(0, -1)) { dir[d] ??= { files: {} }; dir = dir[d].files; } const leaf = parts.at(-1); if (dir[leaf]) continue; const entry = {}; dir[leaf] = entry; entries.push({ relative: '.vite/renderer/main_window/assets/' + name, entry }); replacements.set('.vite/renderer/main_window/assets/' + name, name); }")
    s = rep(s, "  ['.vite/renderer/main_window/assets/hangar-steel.jpg', 'hangar-steel.jpg'],\n", "")
    wr(p, s)

# ---------- versión
for fn, a_, b_ in [('package.json', '"version": "7.1.0"', '"version": "7.2.0"'), ('instalar.nsi', '7.1.0', '7.2.0')]:
    p = os.path.join(F, fn); s = rd(p); s = s.replace(a_, b_); wr(p, s)
print('Roadforge 7.2.0 aplicado')
