# Roadforge 7.0.6 — se quita el aviso de choques de ruedas (decisión de JO: no aporta).
# Se conserva todo lo demás de 7.0.3–7.0.5. Aplicar después de patch_ruedas_705.py.
import sys, os, re
d = sys.argv[1]
JS, APP, CSS = (os.path.join(d, f) for f in ('index-xm3nOg0u.js', 'rf-app.js', 'rf-themes.css'))
def rep(s, old, new, name):
    if s.count(old) != 1: sys.exit(f'ERROR: {name}: encontrado {s.count(old)} veces.')
    return s.replace(old, new)
s = open(JS, encoding='utf8').read()
if 'rfClashPrep(' not in s: sys.exit('ERROR: el aviso ya está quitado o falta el parche 7.0.5.')
s = rep(s, 'try{this.rfClashPrep()}catch(e){console.warn(`rfClash`,e)}', '', 'prep')
s = rep(s, '  let clash=[];try{clash=this.rfClash(wheels,target)}catch(e){console.warn(`rfClash`,e)}\n', '', 'llamada')
s = rep(s, 'liftR:this.rfLift.r,clash};', 'liftR:this.rfLift.r};', 'retorno')
i = s.index('rfClashPrep(){'); j = s.index('rfWheelK(wheel,value) {')
s = s[:i] + s[j:]
open(JS, 'w', encoding='utf8').write(s)
a = open(APP, encoding='utf8').read()
a = rep(a, "if (RFLIFT.clash.length) h += `<div class=\"n rf-clash-n\">⚠ ${L('Algunas ruedas se tocan o sobresalen (marcadas en rojo).', 'Some wheels touch or stick out (marked in red).')}</div>`;\n  ", '', 'pose')
i = a.index('function clashText() {'); j = a.index("addEventListener('rf-wheels-clash'")
a = a[:i] + a[j:]
a = rep(a, "RFLIFT = { f: d?.liftF || 0, r: d?.liftR || 0, clash: d?.clash || [] };\n  queueMicrotask(() => { paintLift(); paintClash(); });",
           "RFLIFT = { f: d?.liftF || 0, r: d?.liftR || 0 };\n  queueMicrotask(paintLift);", 'evento')
a = rep(a, "addEventListener('rf-wheels-open', () => setTimeout(paintClash, 60));\n", '', 'apertura')
a = rep(a, 'var RFLIFT = { f:0, r:0, clash:[] };', 'var RFLIFT = { f:0, r:0 };', 'var')
open(APP, 'w', encoding='utf8').write(a)
c = open(CSS, encoding='utf8').read()
c = re.sub(r'\.wheel-dialog \.rf-clash[^\n]*\n|#rf \.rf-pose \.rf-clash-n[^\n]*\n', '', c)
c = c.replace('/* 7.0.4 · subida por ruedas y aviso de choques */', '/* 7.0.4 · subida por ruedas */')
open(CSS, 'w', encoding='utf8').write(c)
for t, f in ((s, 'js'), (a, 'app'), (c, 'css')):
    if 'clash' in t.replace('rf-wheels-clash', '').lower().replace('rfclash', 'X') and 'Clash' in t: pass
print('OK: parche 7.0.6 aplicado (aviso de choques quitado)')
