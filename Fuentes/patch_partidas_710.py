# Roadforge 7.1.0 · Partidas nueva (tarjetas, resumen, copias) + tema Hangar acero.
# Uso: python3 patch_partidas_710.py <carpeta Fuentes 7.0.8> <carpeta con partidas.js, partidas.css, backups.cjs>
import sys, re, os
F, X = sys.argv[1], sys.argv[2]
rd = lambda p: open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8', newline='').write(s)
def rep(s, a, b, n=1):
    c = s.count(a)
    if c != n: raise SystemExit(f'Esperaba {n} vez/veces y hay {c}: {a[:80]!r}')
    return s.replace(a, b)

# ---------- rf-app.js
p = os.path.join(F, 'rf-app.js'); s = rd(p)
if 'svCatalog' in s: raise SystemExit('Ya aplicado')
s = rep(s, "saves: [], save: null, saveTab: 'stats', saveQ: '',", "saves: [], save: null, saveTab: 'trucks', saveFilter: 'all', saveBase: null, saveBackups: null, saveQ: '',")
s = rep(s, "const THEMES = { industrial: 'Forge Industrial', engineering: 'Forge Engineering' };", "const THEMES = { industrial: 'Forge Industrial', engineering: 'Forge Engineering', hangar: 'Hangar' };")
s = rep(s, "const ICON = {\n", "const ICON = {\n  lock: '<svg width=\"30\" height=\"30\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" aria-hidden=\"true\"><rect x=\"5\" y=\"11\" width=\"14\" height=\"9\" rx=\"2\"/><path d=\"M8 11V8a4 4 0 0 1 8 0v3\"/></svg>',\n")
a = s.index('// ------------------------------------------------------------------ PARTIDAS')
b = s.index('async function writeSave()')
s = s[:a] + rd(os.path.join(X, 'partidas.js')) + s[b:]
s = rep(s, "  try { S.save = structuredClone(await RC().readSaveGame(fp)); } catch (e) { fail(e); }\n",
        "  try { S.save = structuredClone(await RC().readSaveGame(fp)); S.saveBase = structuredClone(S.save); S.saveBackups = null; } catch (e) { fail(e); }\n")
s = rep(s, "    case 'save-write': return writeSave();\n",
        "    case 'save-write': return writeSave();\n"
        "    case 'trk': { const x = S.save?.trucks.find(t => t.id === v); if (!x || x.missing) return; x.unlocked = !x.unlocked; return render(); }\n"
        "    case 'sfilter': S.saveFilter = v; document.querySelectorAll('.rf-stabs .rf-chip').forEach(b => b.classList.toggle('on', b.dataset.v === v)); return svFilterCards();\n"
        "    case 'save-discard': { const b = svBaseline(); if (!b || !await ask(L('Descartar cambios', 'Discard changes'), `<p>${L('Se perderán los cambios sin guardar de esta partida.', 'Unsaved changes to this save will be lost.')}</p>`, L('Descartar', 'Discard'))) return; S.save = structuredClone(b); return render(); }\n"
        "    case 'sbk-make': { busy(L('Haciendo copia…', 'Backing up…')); try { const r = await RC().makeSaveBackup(S.save?.filePath); if (!r?.ok) throw new Error(r?.message); toast('success', L('Copia hecha', 'Backup made')); S.saveBackups = null; } catch (e) { fail(e); } finally { busy(null); } return render(); }\n"
        "    case 'sbk-folder': { const r = await RC().showSaveFolder(S.save?.filePath); if (!r?.ok) fail(r?.message); return; }\n"
        "    case 'sbk-compare': return svCompare(v);\n"
        "    case 'sbk-restore': return svRestore(v);\n")
s = rep(s, "if (el.id === 'rf-sq') { S.saveQ = el.value; render(); return; }", "if (el.id === 'rf-sq') { S.saveQ = el.value; svFilterCards(); return; }")
s = rep(s, "if (el.dataset.sf && S.save) { S.save[el.dataset.sf] = el.type === 'number' ? (el.value === '' ? 0 : Number(el.value)) : el.value; return; }",
        "if (el.dataset.sf && S.save) { S.save[el.dataset.sf] = el.dataset.num ? Math.min(2000000000, Number(el.value.replace(/\\D/g, '')) || 0) : el.type === 'number' ? (el.value === '' ? 0 : Number(el.value)) : el.value; svPaintBar(); return; }")
s = rep(s, "if (k.startsWith('r.')) { x.resources = x.resources || {}; x.resources[k.slice(2)] = n; } else x[k] = n; return; }",
        "if (k.startsWith('r.')) { x.resources = x.resources || {}; x.resources[k.slice(2)] = n; } else x[k] = n; if (k === 'progress') { const bar = el.closest('.rf-smap')?.querySelector('.rf-sbar i'); if (bar) bar.style.width = Math.max(0, Math.min(100, n)) + '%'; } svPaintBar(); return; }")
s = rep(s, "    if (el.id === 'rf-lang') return setLocale(el.value);\n", "    if (el.id === 'rf-lang') return setLocale(el.value);\n    if (el.dataset.num && el.dataset.sf && S.save) { el.value = SV_NUM(S.save[el.dataset.sf]); return; }\n")
s = rep(s, "if (el.dataset.map && el.type === 'checkbox' && S.save) { const x = S.save.maps.find(m => m.id === el.dataset.map); x[el.dataset.k] = el.checked; return; }",
        "if (el.dataset.map && el.type === 'checkbox' && S.save) { const x = S.save.maps.find(m => m.id === el.dataset.map); x[el.dataset.k] = el.checked; return render(); }")
wr(p, s)

# ---------- rf-themes.css
p = os.path.join(F, 'rf-themes.css'); s = rd(p)
if 'Partidas 7.1' not in s: wr(p, s + rd(os.path.join(X, 'partidas.css')))

# ---------- index.cjs (copias de la partida)
p = os.path.join(F, 'index.cjs'); s = rd(p)
if '__rfBackups' not in s:
    s = rep(s, "l.ipcMain.handle(`roadcraft:write-save-game`,(t,n)=>e.writeSaveGame(n))",
            "l.ipcMain.handle(`roadcraft:write-save-game`,(t,n)=>e.writeSaveGame(n)),l.ipcMain.handle(`roadcraft:save-backups`,(t,n)=>globalThis.__rfBackups.list(e,n)),l.ipcMain.handle(`roadcraft:save-backup-make`,(t,n)=>globalThis.__rfBackups.make(e,n)),l.ipcMain.handle(`roadcraft:save-backup-summary`,(t,n)=>globalThis.__rfBackups.summarize(e,n)),l.ipcMain.handle(`roadcraft:save-backup-restore`,(t,n)=>globalThis.__rfBackups.restore(e,n)),l.ipcMain.handle(`roadcraft:save-folder`,(t,n)=>globalThis.__rfBackups.folder(e,n))")
    s = s.rstrip('\n') + '\n' + rd(os.path.join(X, 'backups.cjs')).strip() + '\n'
    wr(p, s)

# ---------- preload.cjs
p = os.path.join(F, 'preload.cjs'); s = rd(p)
if 'listSaveBackups' not in s:
    s = rep(s, "writeSaveGame:t=>e.ipcRenderer.invoke(`roadcraft:write-save-game`,t)",
            "writeSaveGame:t=>e.ipcRenderer.invoke(`roadcraft:write-save-game`,t),listSaveBackups:t=>e.ipcRenderer.invoke(`roadcraft:save-backups`,t),makeSaveBackup:t=>e.ipcRenderer.invoke(`roadcraft:save-backup-make`,t),summarizeSaveBackup:t=>e.ipcRenderer.invoke(`roadcraft:save-backup-summary`,t),restoreSaveBackup:t=>e.ipcRenderer.invoke(`roadcraft:save-backup-restore`,t),showSaveFolder:t=>e.ipcRenderer.invoke(`roadcraft:save-folder`,t)")
    wr(p, s)

# ---------- versión
p = os.path.join(F, 'package.json'); s = rd(p); s = re.sub(r'"version": "7\.0\.8"', '"version": "7.1.0"', s); wr(p, s)
p = os.path.join(F, 'instalar.nsi'); s = rd(p); s = s.replace('7.0.8', '7.1.0'); wr(p, s)
print('Roadforge 7.1.0 aplicado')
