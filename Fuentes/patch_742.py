# Roadforge 7.4.2 — se aplica sobre las Fuentes 7.4.1 (en el sitio).
# Uso: python3 patch_742.py <carpeta Fuentes 7.4.1>
# «Limpiar ajustes fuera de rango» solo aparece si de verdad hay valores fuera de rango y el modo sin límites está apagado.
# Con el modo sin límites activo se muestra un aviso neutro con cuántos valores están fuera del rango habitual.
import sys, os
F = sys.argv[1]
def rd(n): return open(os.path.join(F, n), encoding='utf-8', newline='').read()
def wr(n, s): open(os.path.join(F, n), 'w', encoding='utf-8', newline='').write(s)
def rep(s, a, b, n=1, name=''):
    c = s.count(a)
    if c != n: raise SystemExit(f'{name}: se esperaban {n} apariciones y hay {c}:\n{a[:160]}')
    return s.replace(a, b)

s = rd('receta-app.cjs')
s = rep(s, "    return { i, status: row.status, label: opLabel(row.op, locale), veh: displayName(row.op.group || vehName(row.op.veh), locale), detail };",
        "    return { i, status: row.status, label: opLabel(row.op, locale), veh: displayName(row.op.group || vehName(row.op.veh), locale), detail, range: !!row.range, over: !!row.overRange };", name='report flags')
wr('receta-app.cjs', s)

s = rd('rf-app.js')
s = rep(s, "    (title.startsWith(L('Compro', 'Check')) ? `<button class=\"rf-ghost\" data-act=\"rc-clean-range\">${L('Limpiar ajustes fuera de rango', 'Remove out-of-range settings')}</button>` : '') +",
        "    (!S.unlimited && res.report.some(row => row.range) ? `<button class=\"rf-ghost\" data-act=\"rc-clean-range\">${L('Limpiar ajustes fuera de rango', 'Remove out-of-range settings')}</button>` : '') +\n"
        "    (S.unlimited && res.report.some(row => row.over || row.range) ? (n => `<p class=\"rf-small rf-overnote\">${esc(L(`${n} ${n === 1 ? 'valor está' : 'valores están'} fuera del rango habitual, permitidos por el modo sin límites. Si apagas el modo en Ajustes, aquí aparecerá la opción de limpiarlos.`, `${n} ${n === 1 ? 'value is' : 'values are'} outside the usual range, allowed by no-limits mode. If you turn the mode off in Settings, the option to remove them will appear here.`))}</p>`)(res.report.filter(row => row.over || row.range).length) : '') +", name='clean button')
wr('rf-app.js', s)

s = rd('rf-themes.css')
if '7.4.2' not in s: s += "\n/* ===== 7.4.2 · aviso de valores permitidos por el modo sin límites ===== */\n#rf .rf-overnote{margin:4px 0 8px;padding:8px 12px;border-left:3px solid #e69a2e;background:rgba(230,154,46,.08);border-radius:4px;color:var(--txt2,#cfd2d6)}\n"
wr('rf-themes.css', s)
for n in ('package.json', 'instalar.nsi'):
    s = rd(n); s = s.replace('7.4.1', '7.4.2'); wr(n, s)
