# Roadforge 7.0.3 — el visor muestra las ruedas como las dibuja el juego.
# El juego escala el modelo 3D del neumático de forma uniforme (radio / geomRadius);
# el valor «width» solo cambia la huella física, no el ancho visible.
# Uso: python3 patch_ruedas_703.py <carpeta assets>   (aplicar sobre la 7.0.2)
import sys, os

d = sys.argv[1]
JS = os.path.join(d, 'index-xm3nOg0u.js')
APP = os.path.join(d, 'rf-app.js')

def rep(s, old, new, name):
    n = s.count(old)
    if n != 1:
        sys.exit(f'ERROR: {name}: encontrado {n} veces (se esperaba 1). ¿Ya aplicado o versión distinta?')
    return s.replace(old, new)

s = open(JS, encoding='utf8').read()
if 'rfWheelK(' in s:
    sys.exit('ERROR: el parche 7.0.3 ya está aplicado.')

s = rep(s,
"""      wheel.w.scale.multiplyScalar(value.radius/wheel.r);
      wheel.w.scale[axis]=wheel.scale[axis]*value.width/wheel.wd;""",
"""      /* 7.0.3: escala uniforme como el juego (radio/geomRadius); el ancho físico no estira el modelo */
      wheel.w.scale.multiplyScalar(this.rfWheelK(wheel,value));""", 'escala rueda')

s = rep(s,
"""    const r=value?.radius??wheel.r, w=value?.width??wheel.wd;""",
"""    const r=value?.radius??wheel.r, w=value?(wheel.repW??wheel.wd)*this.rfWheelK(wheel,value):wheel.wd;""", 'huella')

s = rep(s,
"""rfKeepWheelsInView() {""",
"""rfWheelK(wheel,value) {
  const r0=wheel.loadedRadius>0?wheel.loadedRadius:wheel.r;
  const g0=value?.loadedGeom>0?value.loadedGeom:1, g1=value?.geom>0?value.geom:g0;
  const k=(value?.radius/r0)*(g0/g1);
  return Number.isFinite(k)&&k>0?k:1;
}
rfKeepWheelsInView() {""", 'rfWheelK')

s = rep(s,
"""  wheel.replacement=null;
  for (const {node,visible} of wheel.originalChildren) node.visible=visible;
  if (!wanted) return;
  UC(wanted).then(asset=>{""",
"""  wheel.replacement=null;
  wheel.repW=null;
  for (const {node,visible} of wheel.originalChildren) node.visible=visible;
  if (!wanted) return;
  Promise.all([UC(wanted), wheel.model?UC(wheel.model):undefined]).then(([asset,old])=>{""", 'carga modelos')

s = rep(s,
"""    const diameter=(wheel.r*2)/asset.diameter, width=wheel.wd/asset.width;""",
"""    /* 7.0.3: el modelo nuevo conserva sus proporciones reales (mismas unidades que el modelo original) */
    const u=(wheel.r*2)/(old?.diameter>0?old.diameter:asset.diameter);""", 'escala modelo nuevo')

s = rep(s,
"""    mesh.scale.set(diameter,diameter,width);""",
"""    mesh.scale.setScalar(u);
    wheel.repW=asset.width*u;""", 'mesh uniforme')

s = rep(s,
"""    wheel.replacement=base;
    if (this.rfState.wheelEditing) this.rfKeepWheelsInView();""",
"""    wheel.replacement=base;
    if (this.rfState.wheelEditing) this.rfKeepWheelsInView();
    try{this.rfApply()}catch(e){console.warn(`rfApply`,e)}""", 'refresco huella')
open(JS, 'w', encoding='utf8').write(s)

a = open(APP, encoding='utf8').read()
a = rep(a,
"""    const width = draft?.width > 0 ? draft.width : current.width;
    return [[wheel.className,{
      radius, width, model: draft?.model || current.model, loadedModel: current.model,""",
"""    const width = draft?.width > 0 ? draft.width : current.width;
    const geom = draft?.geomRadius > 0 ? draft.geomRadius : current.geomRadius;
    return [[wheel.className,{
      radius, width, model: draft?.model || current.model, loadedModel: current.model,
      geom: geom > 0 ? geom : 1, loadedGeom: current.geomRadius > 0 ? current.geomRadius : 1,""", 'wheelTargets')
open(APP, 'w', encoding='utf8').write(a)
print('OK: parche 7.0.3 aplicado')

# Visor 3D pequeño del diálogo de ruedas: tampoco se estira a lo ancho
s = open(JS, encoding='utf8').read()
s = rep(s, "let e=n.radius?n.radius*2/u.diameter:1,t=n.width?n.width/u.width:e;d.scale.set(e,e,t)",
           "let e=n.radius?n.radius*2/u.diameter:1;d.scale.set(e,e,e)", 'mini visor')
open(JS, 'w', encoding='utf8').write(s)
print('OK: mini visor')
