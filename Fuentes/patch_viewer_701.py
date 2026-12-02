# 7.0.1 · vistas fijas solo con el vehículo, encuadre más ajustado y cotas sin solaparse
import sys,re
p=sys.argv[1]
s=open(p,encoding='utf-8').read()
def rep(old,new):
    global s
    assert s.count(old)==1,(s.count(old),old[:90])
    s=s.replace(old,new)
# encuadre más ajustado en vistas planas
rep('return{dir:D,margin:B.margin,fov:3,yaw:0,lift:0,shift:0,dimsK:B.dimsK};',
    'return{dir:D,margin:1.06,fov:3,yaw:0,lift:0,shift:0,dimsK:1.16};')
# sustituir rfUnderTick: en vistas fijas se ocultan el taller, la plataforma y (en Superior/Inferior) el suelo
a=s.index('rfUnderTick(){'); b=s.index('rfAxles(){')
s=s[:a]+r'''rfUnderTick(){
  // 7.0.1 · En las vistas fijas solo se ve el vehículo: taller (paredes, columnas, lámparas, logo) y plataforma
  // pasan a la capa 1, que la cámara no dibuja; las luces siguen encendidas. En Superior e Inferior tampoco el suelo.
  const v=this.rfView||`persp`,flat=v!==`persp`,key=flat?v:``;
  if(v===`bottom`&&this.rfEContacts)this.rfEContacts.visible=!1;
  if(this.rfHideKey===key)return;
  if(this.rfHidden){for(const[o,m]of this.rfHidden)o.layers.mask=m;this.rfHidden=null}
  if(this.rfHideKey===`bottom`&&!flat||this.rfHideKey===`bottom`&&key!==`bottom`){try{this.rfApply()}catch{}}
  this.rfHideKey=key;if(!flat)return;
  const list=[],seen=new Set(),hide=o=>{if(!o||seen.has(o)||o.isLight)return;seen.add(o);list.push([o,o.layers.mask]);o.layers.set(1)};
  const deep=g=>g&&g.isObject3D&&g.traverse(o=>{if(o.isMesh||o.isLine||o.isLineSegments||o.isPoints||o.isSprite)hide(o)});
  deep(this.rfG);deep(this.rfDisc);deep(this.rfPit);deep(this.rfHole);deep(this.rfLip);
  for(const c of this.scene.children){if(c===this.vehicle||c===this.rfEContacts||c===this.rfFloor||c.isLight)continue;deep(c)}
  if(v===`top`||v===`bottom`)deep(this.rfFloor);
  this.rfHidden=list;
}
rfDeclutter(){
  // 7.0.1 · Cotas que se pisan (p. ej. ejes muy juntos de orugas): se oculta la que llega después.
  const now=performance.now();if(now-(this.rfDecl||0)<160)return;this.rfDecl=now;
  const box=this.host?.querySelector?.(`.rf-dims-lab`);if(!box)return;
  const els=[...box.children];if(!els.length)return;
  const pri=e=>e.classList.contains(`len`)||e.classList.contains(`hgt`)?0:1;
  els.sort((a,b)=>pri(a)-pri(b));
  const kept=[];
  for(const e of els){e.style.visibility=``;const r=e.getBoundingClientRect();if(!r.width){continue}
    const hit=kept.some(k=>r.left<k.right+2&&r.right>k.left-2&&r.top<k.bottom+1&&r.bottom>k.top-1);
    if(hit&&pri(e))e.style.visibility=`hidden`;else kept.push(r)}
}
'''+s[b:]
rep('rfDimsSafe(){try{this.rfDimsTick()}','rfDimsSafe(){try{this.rfDimsTick();this.rfDeclutter()}')
rep('this.vehicle.rotation.y=0;let t=NS(this.vehicle);','this.vehicle.rotation.y=0;const rfx=[this.rfAO,this.rfGhost].filter(o=>o&&o.visible);rfx.forEach(o=>o.visible=!1);let t=NS(this.vehicle);rfx.forEach(o=>o.visible=!0);')
open(p,'w',encoding='utf-8').write(s)
print('ok')
