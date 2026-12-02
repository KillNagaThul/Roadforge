import sys
p=sys.argv[1]
s=open(p,encoding='utf-8').read()
def rep(old,new):
    global s
    assert s.count(old)==1,(s.count(old),old[:80])
    s=s.replace(old,new)

NAV_ON='this.controls.enablePan=!0;this.controls.zoomToCursor=!0;this.controls.screenSpacePanning=!0;if(!this.rfNavOn){this.rfNavOn=1;this.controls.addEventListener(`start`,()=>{this.rfHold=!0;this.rfNavGoal=null})}'
# 1) rfGarage: activar desplazamiento y zoom hacia el ratón
rep('this.controls.enableRotate=!1;this.controls.enablePan=!1;this.controls.enableZoom=!0;',
    'this.controls.enableRotate=!1;'+NAV_ON+'this.controls.enableZoom=!0;')
# 2) doble clic: centrar en la pieza señalada (si no hay pieza, como antes)
rep('el.addEventListener(`dblclick`,()=>{this.rfYawT=0;this.rfPitchT=0});',
    'el.addEventListener(`dblclick`,e=>{let ok=!1;try{ok=this.rfPick(e)}catch(x){console.warn(`rfPick`,x)}if(!ok){this.rfYawT=0;this.rfPitchT=0}});')
# 3) arrastrar con el botón izquierdo en una vista fija vuelve a Perspectiva 3D
rep('el.addEventListener(`pointermove`,e=>{if(!drag)return;',
    'el.addEventListener(`pointermove`,e=>{if(!drag)return;if(this.rfFlat&&Math.abs(e.clientX-drag.x)>3)this.rfSetView(`persp`);')
# 4) giro automático: no en vistas fijas ni mientras el usuario mira un detalle
rep('else if(this.moving&&this.canTravel&&now>this.rfUserUntil){',
    'else if(this.moving&&this.canTravel&&now>this.rfUserUntil&&!this.rfHold&&!this.rfFlat){')
# 5) niebla relativa a la distancia en vistas planas; suelo oculto en vista inferior
rep('this.scene.fog.near=40;this.scene.fog.far=120;',
    'this.scene.fog.near=40;this.scene.fog.far=120;if(this.rfFlat){const fd=this.camera.position.distanceTo(this.controls.target);this.scene.fog.near=fd+30;this.scene.fog.far=fd+160}this.rfUnderTick&&this.rfUnderTick();')
# 6) encuadre según la vista elegida
rep('const C=globalThis.__RFCAM||RFCAM;','const C=this.rfViewCam?this.rfViewCam():(globalThis.__RFCAM||RFCAM);')
rep('let n=this.camera.position.distanceTo(this.controls.target);this.controls.minDistance=Math.max(1,n*.4),this.controls.maxDistance=Math.max(35,n*1.8),',
    'let n=this.camera.position.distanceTo(this.controls.target);'+NAV_ON+'this.controls.maxPolarAngle=this.rfFlat?Math.PI:Math.PI*.48;this.rfFitDist=n;this.rfHold=!!this.rfFlat;this.rfNavGoal=null;this.controls.minDistance=Math.max(this.rfFlat?4:1,n*.05),this.controls.maxDistance=Math.max(35,n*1.8),')
# 7) bucle: movimiento suave hacia el punto elegido y límites
rep(',this.controls.update(),this.body.children.length){',',this.controls.update(),this.rfNavTick&&this.rfNavTick(t),this.body.children.length){')

METHODS=r'''rfViewCam(){
  // 7.0 · Vistas: Perspectiva 3D (la de siempre) y vistas fijas planas (teleobjetivo de 3°, sin deformación apreciable).
  const B=globalThis.__RFCAM||RFCAM,v=this.rfView||`persp`;if(v===`persp`)return B;
  const D={iso:[1,.8165,1],side:[1,0,0],front:[0,0,1],rear:[0,0,-1],top:[.0006,1,0],bottom:[.0006,-1,0]}[v]||[1,0,0];
  return{dir:D,margin:B.margin,fov:3,yaw:0,lift:0,shift:0,dimsK:B.dimsK};
}
rfSetView(v){
  if(![`persp`,`iso`,`side`,`front`,`rear`,`top`,`bottom`].includes(v))v=`persp`;
  this.rfView=v;this.rfFlat=v!==`persp`;this.rfYawT=0;this.rfYaw=0;
  this.fitCamera();
  dispatchEvent(new CustomEvent(`rf-view`,{detail:{view:v}}));
  return v;
}
rfUnderTick(){
  const on=this.rfView===`bottom`,list=[this.rfFloor,this.rfDisc,this.rfEContacts,this.rfPit,this.rfHole,this.rfLip].filter(Boolean);
  if(on){if(!this.rfUnderSaved){this.rfUnderSaved=list.map(o=>[o,o.visible])}for(const o of list)o.visible=!1}
  else if(this.rfUnderSaved){for(const[o,vis]of this.rfUnderSaved)o.visible=o===this.rfEContacts?o.visible||vis:vis;this.rfUnderSaved=null;try{this.rfApply()}catch{}}
}
rfAxles(){
  const out=[];for(const w of this.rfW??[]){const a=out.find(a=>Math.abs(a.z-w.v.z)<.35);if(a){a.n++;a.z+=(w.v.z-a.z)/a.n;a.y+=(w.v.y-a.y)/a.n;a.r=Math.max(a.r,w.r)}else out.push({z:w.v.z,y:w.v.y,r:w.r,n:1})}
  return out.sort((a,b)=>b.z-a.z);
}
rfGoto(kind,i){
  const b=this.vehicleBounds;if(!b||b.isEmpty())return!1;
  if(kind===`all`){this.fitCamera();return!0}
  const H=b.max.y-b.min.y,Lz=b.max.z-b.min.z,cx=(b.min.x+b.max.x)/2;let p,s;
  if(kind===`cab`){p=new Y(cx,b.min.y+H*.55,b.max.z-Math.min(Lz*.2,3.4));s=Math.max(H*.62,2.4)}
  else if(kind===`end`){p=new Y(cx,b.min.y+H*.45,b.min.z+Math.min(Lz*.16,3.2));s=Math.max(H*.62,2.4)}
  else{const a=this.rfAxles()[i];if(!a)return!1;p=new Y(cx,a.y,a.z);s=Math.max(a.r*2.4,1.5)}
  this.rfHold=!0;if(!this.rfFlat)this.rfYawT=0;
  const d=s/Math.tan(gl.degToRad(this.camera.fov/2));
  this.rfNavGoal={local:p,dist:Math.max(this.controls.minDistance,Math.min(this.controls.maxDistance,d))};
  return!0;
}
rfPick(e){
  // Doble clic: rayo desde la cámara contra las cajas de las piezas; elige la pieza más pequeña cercana al punto.
  if(!this.body.children.length)return!1;
  const el=this.renderer.domElement,r=el.getBoundingClientRect();if(!r.width||!r.height)return!1;
  const x=(e.clientX-r.left)/r.width*2-1,y=-((e.clientY-r.top)/r.height)*2+1;
  this.camera.updateMatrixWorld();
  const o=this.camera.position.clone(),d=new Y(x,y,.5).unproject(this.camera).sub(o).normalize(),hits=[];
  this.vehicle.updateMatrixWorld(!0);
  this.vehicle.traverseVisible(m=>{
    if(!m.isMesh||!m.geometry||m.parent===this.rfGhost)return;
    if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();if(!m.geometry.boundingBox)return;
    const bb=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);let t0=-1/0,t1=1/0;
    for(const k of[`x`,`y`,`z`]){const dk=d[k],ok=o[k];if(Math.abs(dk)<1e-9){if(ok<bb.min[k]||ok>bb.max[k])return;continue}
      let a=(bb.min[k]-ok)/dk,c=(bb.max[k]-ok)/dk;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c)}
    if(t1<Math.max(t0,0))return;const sz=bb.getSize(new Y);hits.push({t0:Math.max(t0,0),t1,v:sz.x*sz.y*sz.z})});
  if(!hits.length)return!1;
  const near=Math.min(...hits.map(h=>h.t0)),tol=Math.max(.6,this.vehicleBounds.getSize(new Y).length()*.04);
  const h=hits.filter(h=>h.t0<=near+tol).sort((a,b)=>a.v-b.v)[0];
  const p=o.clone().addScaledVector(d,(h.t0+h.t1)/2);
  const cur=this.camera.position.distanceTo(this.controls.target);
  this.rfHold=!0;
  this.rfNavGoal={local:this.vehicle.worldToLocal(p),dist:Math.max(this.controls.minDistance,cur*.55)};
  return!0;
}
rfNavTick(dt){
  const c=this.controls,g=this.rfNavGoal;
  if(g){
    const w=this.vehicle.localToWorld(g.local.clone()),k=Math.min(1,(dt||.016)*6);
    const off=this.camera.position.clone().sub(c.target),len=off.length()||1;
    const nt=c.target.clone().lerp(w,k),nl=g.dist?len+(g.dist-len)*k:len;
    off.setLength(nl);c.target.copy(nt);this.camera.position.copy(nt).add(off);
    if(nt.distanceTo(w)<.005&&(!g.dist||Math.abs(nl-g.dist)<.01))this.rfNavGoal=null;
  }
  // El punto de mira no puede salir de la zona del vehículo (evita perderse al desplazar).
  const b=this.vehicleBounds;
  if(this.rfHold&&b&&!b.isEmpty()){
    const lt=this.vehicle.worldToLocal(c.target.clone()),m=1.5;
    const cl=lt.clone().clamp(new Y(b.min.x-m,b.min.y-.5,b.min.z-m),new Y(b.max.x+m,b.max.y+m,b.max.z+m));
    if(cl.distanceToSquared(lt)>1e-8){const dl=this.vehicle.localToWorld(cl).sub(c.target);c.target.add(dl);this.camera.position.add(dl)}
  }
}
rfFrameVehicle() {
  this.fitCamera();
}'''
rep('rfFrameVehicle() {\n  this.fitCamera();\n}',METHODS)
rep('this.controls.maxDistance = Math.max(35,size.length()*3);\n}','this.controls.maxDistance = Math.max(35,size.length()*3,(this.rfFitDist||0)*1.8);\n}')
open(p,'w',encoding='utf-8').write(s)
print('ok')
