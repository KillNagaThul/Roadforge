# Roadforge 7.0.5 — corrige avisos de choque falsos (aplicar después de patch_ruedas_704.py)
# Fallo: con un neumático de otro vehículo, el aviso usaba el diámetro del neumático ANTERIOR
# (no el del nuevo) y los aros rojos salían más grandes que la rueda. Además se afina la carrocería.
import sys, os
JS = os.path.join(sys.argv[1], 'index-xm3nOg0u.js')
s = open(JS, encoding='utf8').read()
if 'rfClashPrep(' not in s: sys.exit('ERROR: falta el parche 7.0.4.')
if 'wheel.repR=' in s: sys.exit('ERROR: el parche 7.0.5 ya está aplicado.')
def rep(old, new, name):
    global s
    if s.count(old) != 1: sys.exit(f'ERROR: {name}: encontrado {s.count(old)} veces.')
    s = s.replace(old, new)
rep('  wheel.repW=null;\n', '  wheel.repW=null;wheel.repR=null;\n', 'reset')
rep('    wheel.repW=asset.width*u;', '    wheel.repW=asset.width*u;wheel.repR=asset.diameter*u/2;', 'radio modelo nuevo')
rep('R:w.r*k,', 'R:(w.repR??w.r)*k,', 'radio real')
# carrocería: solo cuenta lo que entra en la banda de la banda de rodadura (no piezas dentro de la llanta), con 5 puntos mínimo
rep('for(let j=0;j<pts.length&&n<3;j+=3){q0.set(pts[j],pts[j+1],pts[j+2]);q.copy(q0).applyMatrix4(T);\n      if(Math.abs(q.x-a.c.x)>=a.hw*.97||Math.hypot(q.y-a.c.y,q.z-a.c.z)>=a.R*.97)continue;',
    'for(let j=0;j<pts.length&&n<5;j+=3){q0.set(pts[j],pts[j+1],pts[j+2]);q.copy(q0).applyMatrix4(T);\n      const dd=Math.hypot(q.y-a.c.y,q.z-a.c.z);if(Math.abs(q.x-a.c.x)>=a.hw*.95||dd>=a.R*.97||dd<a.R*.75)continue;', 'banda')
rep('if(n>=3){out.push({t:`body`', 'if(n>=5){out.push({t:`body`', 'minimo')
rep('if(o>lim+.03)out.push', 'if(o>lim+.05)out.push', 'sobresale')
# aros: se ocultan detrás de la carrocería (antes se veían a través de todo)
rep('new Zd({color:0xff3b30,transparent:!0,opacity:.92,depthTest:!1,', 'new Zd({color:0xff3b30,transparent:!0,opacity:.92,depthTest:!0,', 'aros')
rep('new ph(a.R*.9,a.R*1.03,48)', 'new ph(a.R*.93,a.R*1.02,64)', 'aro fino')
open(JS, 'w', encoding='utf8').write(s); print('OK: parche 7.0.5 aplicado')
