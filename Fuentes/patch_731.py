# Roadforge 7.3.1 — se aplica sobre las Fuentes 7.3.0 (en el sitio).
# Uso: python3 patch_731.py <carpeta Fuentes 7.3.0> <carpeta parches>
# Issue #7: depósito de reserva, avisos de agua (camión y cabina) y ángulo de giro por eje.
# Después hay que regenerar la referencia de fábrica: node gen_ref_731.cjs <PAK de fábrica> .
import sys, os, shutil

F, P = sys.argv[1], sys.argv[2]
def rd(n): return open(os.path.join(F, n), encoding='utf-8', newline='').read()
def wr(n, s): open(os.path.join(F, n), 'w', encoding='utf-8', newline='').write(s)
def rep(s, a, b, n=1, name=''):
    c = s.count(a)
    if c != n: raise SystemExit(f'{name}: se esperaban {n} apariciones y hay {c}:\n{a[:160]}')
    return s.replace(a, b)

# ------------------------------------------------------------------ index.cjs
s = rd('index.cjs')
s = rep(s, "this.createParameters(e.content,Eh,o)", "this.createParameters(e.content,Eh.concat(require((0,d.join)(Oh,`rf-731.cjs`)).specs(e.content)),o)", name='specs')
s = rep(s, "captured=!!spec.linkedProportional && Object.hasOwn(capturedLinks??{},key);",
        "captured=!!(spec.linkedProportional||spec.linkedOffset||spec.rfLinkCaptured) && Object.hasOwn(capturedLinks??{},key);", name='captured')
s = rep(s, "    let next=value;\n    if(spec.linkedProportional &&",
        "    let next=value;\n    if(spec.linkedOffset && typeof parameter.original===\"number\" && typeof factory===\"number\" && typeof value===\"number\")next=Number((factory+value-parameter.original).toFixed(4));\n    else if(spec.linkedProportional &&", name='offset')
# insertar steeringAngle como primera línea de la rueda (no dentro de «offset»)
s = rep(s, "RSSinsertVirtual(e,t){let nl=e.includes(`\\r\\n`)?`\\r\\n`:`\\n`,indOf=k=>{let s=e.lastIndexOf(`\\n`,k-1)+1;return/^[ \\t]*/.exec(e.slice(s))[0]},b=this.findNestedRange(e,t.path);",
        "RSSinsertVirtual(e,t){let nl=e.includes(`\\r\\n`)?`\\r\\n`:`\\n`,indOf=k=>{let s=e.lastIndexOf(`\\n`,k-1)+1;return/^[ \\t]*/.exec(e.slice(s))[0]},b=this.findNestedRange(e,t.path);if(t.rfInsertFirst&&b.end>b.start){let at=e.indexOf(`\\n`,b.start)+1,fl=/^([ \\t]*)\\S/.exec(e.slice(at)),ind=fl?fl[1]:indOf(b.start-1)+`   `;return e.slice(0,at)+`${ind}${t.field}   =   0`+nl+e.slice(at)}", name='insert first')
wr('index.cjs', s)

# ------------------------------------------------------------------ rf-app.js (textos)
s = rd('rf-app.js')
s = rep(s, "HEIGHT_LABELS.rfWheelLive = ['Vista previa en directo en el vehículo', 'Live preview in the vehicle viewer'];",
        "HEIGHT_LABELS.rfWheelLive = ['Vista previa en directo en el vehículo', 'Live preview in the vehicle viewer'];\n"
        "Object.assign(HEIGHT_LABELS, {\n"
        "  rfReserveCap: ['Depósito de reserva', 'Reserve tank'],\n"
        "  rfReserveCapHelp: ['Capacidad del depósito de reserva. El combustible inicial de la reserva cambia en la misma proporción.', 'Reserve tank capacity. The reserve starting fuel changes in the same proportion.'],\n"
        "  rfReserveInf: ['Reserva infinita', 'Infinite reserve'],\n"
        "  rfReserveInfHelp: ['El depósito de reserva no se gasta nunca.', 'The reserve tank never runs out.'],\n"
        "  rfWater: ['Agua', 'Water'],\n"
        "  rfWaterHeight: ['Altura del punto de inundación', 'Flood check height'],\n"
        "  rfWaterHeightHelp: ['Altura del punto que comprueba si el camión está bajo el agua. Más alto = puede meterse en agua más profunda antes de inundarse. Experimental: pruébalo en una copia.', 'Height of the point that checks whether the truck is underwater. Higher = deeper water before it floods. Experimental: test it on a copy.'],\n"
        "  rfWaterWarn: ['Nivel del aviso de agua', 'Water warning level'],\n"
        "  rfWaterWarnHelp: ['Parte de la altura del punto de inundación a la que salta el aviso (0,75 = al 75 %).', 'Share of the flood check height at which the warning appears (0.75 = at 75%).'],\n"
        "  rfFloodTime: ['Tiempo hasta inundarse', 'Time to flood'],\n"
        "  rfFloodTimeHelp: ['Segundos bajo el agua antes de que el camión se inunde.', 'Seconds underwater before the truck floods.'],\n"
        "  rfCockpitWater: ['Altura del aviso de agua en cabina', 'Cockpit water warning height'],\n"
        "  rfCockpitWaterHelp: ['Sube o baja a la vez los 4 puntos que comprueban si entra agua en la cabina. Más alto = el aviso salta más tarde. Experimental.', 'Raises or lowers the 4 points that check for water in the cockpit. Higher = the warning appears later. Experimental.'],\n"
        "  rfSteerHelp: ['Ángulo de giro de las ruedas de este eje. Negativo = giran al contrario (por ejemplo, ejes traseros). En los ejes que no giraban se añade el ajuste al guardar. Experimental: pruébalo en una copia.', 'Steering angle of this axle\\'s wheels. Negative = they turn the opposite way (for example rear axles). Axles that did not steer get the setting added when you save. Experimental: test it on a copy.'],\n"
        "});\n"
        "function rfSteerLabel(k) { const [, n, key] = k.split(':'); const nm = String(key || '').replace(/^(bone)?wheel_?/, '').replace(/([a-z])(\\d)/g, '$1 $2').replace(/_/g, ' ').replace(/\\b0+(\\d)/g, '$1').trim(); const tr = { front: L('delantero', 'front'), rear: L('trasero', 'rear'), middle: L('central', 'middle'), truck: L('camión', 'truck'), trailer: L('remolque', 'trailer'), semitrailer: L('semirremolque', 'semitrailer') }; return `${L('Ángulo de giro · eje', 'Steering angle · axle')} ${n}${nm ? ' (' + nm.split(' ').map(w => tr[w] ?? w).join(' ') + ')' : ''}`; }", name='labels')
s = rep(s, "const t = k => Object.hasOwn(HEIGHT_LABELS,k) ? L(...HEIGHT_LABELS[k])",
        "const t = k => typeof k === 'string' && k.startsWith('rfSteerAxle:') ? rfSteerLabel(k) : Object.hasOwn(HEIGHT_LABELS,k) ? L(...HEIGHT_LABELS[k])", name='t steer')
wr('rf-app.js', s)

# ------------------------------------------------------------------ «Mis modificaciones»: se pueden añadir estos campos
s = rd('receta-app.cjs')
s = rep(s, "startFuelTankVolume: 'Combustible inicial',", "startFuelTankVolume: 'Combustible inicial', steeringAngle: 'Ángulo de giro', infinityFuel: 'Combustible infinito', warningLevel: 'Nivel del aviso de agua', floodTime: 'Tiempo hasta inundarse',", name='labels es')
s = rep(s, 'startFuelTankVolume: "Starting fuel",', 'startFuelTankVolume: "Starting fuel", steeringAngle: "Steering angle", infinityFuel: "Infinite fuel", warningLevel: "Water warning level", floodTime: "Time to flood",', name='labels en')
s = rep(s, "const ADDABLE = new Set(['centerOfMassOffset']);", "const ADDABLE = new Set(['centerOfMassOffset', 'steeringAngle', 'rootOffsetPosition']);", name='addable')
wr('receta-app.cjs', s)

# ------------------------------------------------------------------ icono de la pestaña Agua
s = rd('rf-themes.css')
if '/* ---- Roadforge 7.3.1' not in s: s += open(os.path.join(P, 'design731.css'), encoding='utf-8').read()
wr('rf-themes.css', s)

# ------------------------------------------------------------------ módulo nuevo, empaquetado y versión
shutil.copyfile(os.path.join(P, 'rf-731.cjs'), os.path.join(F, 'rf-731.cjs'))
s = rd('reconstruir-asar.cjs')
s = rep(s, "'rf-mode.cjs'];", "'rf-mode.cjs', 'rf-731.cjs'];", name='asar extra')
wr('reconstruir-asar.cjs', s)
for n in ('package.json', 'instalar.nsi'):
    s = rd(n); s = s.replace('7.3.0', '7.3.1'); wr(n, s)
print('Roadforge 7.3.1: parches aplicados. Falta regenerar rf-original-values.json con gen_ref_731.cjs.')
