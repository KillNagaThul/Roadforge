# Roadforge 7.0.4 — sobre la 7.0.3 (aplicar después de patch_ruedas_703.py)
#  1) «Ancho» del neumático pasa a llamarse «Ancho de agarre» y se explica que no cambia el ancho visible.
#  2) Selector de neumáticos: ancho visible real de cada neumático y opción «Más anchos primero».
#  3) Subida del vehículo por ruedas más grandes: aviso bajo «Altura de suspensión» y cotas con la altura real.
#  4) Aviso (sin bloquear) cuando las ruedas se tocan entre sí, tocan la carrocería o sobresalen del chasis:
#     texto en «Ruedas y neumáticos» y aros rojos en el visor.
# Uso: python3 patch_ruedas_704.py <carpeta assets>
import sys, os
d = sys.argv[1]
JS, APP, CSS = (os.path.join(d, f) for f in ('index-xm3nOg0u.js', 'rf-app.js', 'rf-themes.css'))

def rep(s, old, new, name, n=1):
    c = s.count(old)
    if c != n:
        sys.exit(f'ERROR: {name}: encontrado {c} veces (se esperaba {n}).')
    return s.replace(old, new)

s = open(JS, encoding='utf8').read()
if 'rfWheelK(' not in s: sys.exit('ERROR: falta el parche 7.0.3.')
if 'rfClashPrep(' in s: sys.exit('ERROR: el parche 7.0.4 ya está aplicado.')

# ---------- 1) textos ----------
s = rep(s, 'wheelsWidth:`Ancho`', 'wheelsWidth:`Ancho de agarre`', 'es1')
s = rep(s, 'wheels_width:`Ancho`', 'wheels_width:`Ancho de agarre`', 'es2')
s = rep(s, 'wheelsWidth:`Width`', 'wheelsWidth:`Grip width`', 'en1')
s = rep(s, 'wheels_width:`Width`', 'wheels_width:`Grip width`', 'en2')
s = rep(s, 'wheelsViewFront:`Vista frontal (ancho)`', 'wheelsViewFront:`Vista frontal (huella)`', 'es3')
s = rep(s, 'wheelsViewFront:`Front view (width)`', 'wheelsViewFront:`Front view (footprint)`', 'en3')
s = rep(s, 'Elige un neumático de otro vehículo y ajusta su tamaño, peso y agarre.',
        'Elige un neumático de otro vehículo y ajusta su tamaño, peso y agarre. El «Ancho de agarre» solo cambia la huella con la que el neumático pisa y agarra; no ensancha el neumático que se ve. Para ruedas más anchas, elige un neumático más ancho («Más anchos primero»).', 'es4')
s = rep(s, 'Pick a tire from another vehicle and adjust its size, weight and grip.',
        'Pick a tire from another vehicle and adjust its size, weight and grip. «Grip width» only changes the footprint the tire grips with; it does not widen the visible tire. For wider wheels, pick a wider tire («Widest first»).', 'en4')
s = rep(s, '${T(`Ancho`,`Width`)}', '${T(`Ancho agarre`,`Grip width`)}', 'cotas ancho', 2)

# ---------- 2) selector de neumáticos ----------
s = rep(s, 'v=B(!1),y=0;jn(',
 'v=B(!1),y=0,RFvw=B({}),RFsw=B(!1),RFld=!1;'
 'async function RFload(){if(RFld)return;RFld=!0;try{for(const t of l.value){if(!n.open)break;if(t.model in RFvw.value)continue;let a;try{a=await UC(t.model)}catch{}'
 'RFvw.value={...RFvw.value,[t.model]:a&&t.data?.radius>0&&a.diameter>0?2*t.data.radius*a.width/a.diameter:null}}}finally{RFld=!1}}jn(', 'vars')
s = rep(s, 'g.value=``}}let k=Aa(', 'g.value=``}RFload()}let k=Aa(', 'carga anchos')
s = rep(s, 'return e?l.value.filter(t=>', 'let r=e?l.value.filter(t=>', 'filtro1')
s = rep(s, '.toLowerCase().includes(e)):l.value});function A(',
 '.toLowerCase().includes(e)):l.value;return RFsw.value?[...r].sort((a,b)=>(RFvw.value[b.model]??-1)-(RFvw.value[a.model]??-1)):r});function A(', 'orden')
s = rep(s, 'ia(` `+L(e.t(`wheelsCopyGrip`)),1)]),',
 'ia(` `+L(e.t(`wheelsCopyGrip`)),1)]),W(`label`,{class:`copy-grip`},[Tn(W(`input`,{"onUpdate:modelValue":n[20]||=e=>RFsw.value=e,type:`checkbox`},null,512),[[Do,RFsw.value]]),ia(` `+(document.documentElement.lang===`en`?`Widest first (visible width)`:`Más anchos primero (ancho visible)`))]),', 'casilla')
s = rep(s, 'L(e.t(`wheelsWidth`))+` `+L(x(t.data.width))+` · `+L(e.t(`wheelsRadius`))+` `+L(x(t.data.radius))+` · `',
 'L(RFvw.value[t.model]?(document.documentElement.lang===`en`?`Visible width `:`Ancho visible `)+x(RFvw.value[t.model])+` m · `:``)+`Ø `+L(x(2*(t.data.radius??0)))+` m · `+L(e.t(`wheelsWidth`))+` `+L(x(t.data.width))+` · `', 'ficha')

# ---------- 3) y 4) visor ----------
s = rep(s, 'this.rfCaptureReference(W);', 'try{this.rfClashPrep()}catch(e){console.warn(`rfClash`,e)}this.rfCaptureReference(W);', 'prep')
s = rep(s, 'this.rfEContacts.visible=false;\n    return null;',
 'this.rfEContacts.visible=false;\n    this.rfLift={f:0,r:0};dispatchEvent(new CustomEvent(`rf-wheels-clash`,{detail:null}));\n    return null;', 'sin ruedas')
s = rep(s, '  this.rfEContacts.visible=true;\n',
 '  let clash=[];try{clash=this.rfClash(wheels,target)}catch(e){console.warn(`rfClash`,e)}\n'
 '  const lo=f=>{const l=wheels.filter(w=>!!w.front===f),L=l.length?l:wheels;return L.reduce((s,w)=>{const v=target(w);return s+(v&&v.originalRadius>0?v.radius-v.originalRadius:0)},0)/L.length};\n'
 '  this.rfLift={f:lo(!0),r:lo(!1)};\n'
 '  this.rfEContacts.visible=true;\n', 'apply')
s = rep(s, 'return {front,rear,matched};',
 'const rfRes={front,rear,matched,liftF:this.rfLift.f,liftR:this.rfLift.r,clash};dispatchEvent(new CustomEvent(`rf-wheels-clash`,{detail:rfRes}));return rfRes;', 'retorno')

s = rep(s, 'rfWheelK(wheel,value) {', r'''rfClashPrep(){
  /* 7.0.4: puntos de carrocería alrededor de cada rueda (en la pose de reposo) para avisar de choques */
  const W=this.rfW||[];this.rfClashPts=null;this.rfClashSide=null;if(!W.length)return;
  this.vehicle.updateMatrixWorld(!0);
  const skip=new Set();W.forEach(w=>w.w.traverse(o=>skip.add(o)));
  const vInv=this.vehicle.matrixWorld.clone().invert(),m=new X(),p=new Y();
  const C=W.map(w=>({c:w.v,r:w.r,hw:w.wd/2,pts:[]}));let mn=1/0,mx=-1/0;
  this.body.traverseVisible(o=>{
    if(!o.isMesh||!o.geometry||skip.has(o)||o.isSkinnedMesh||o===this.rfAO)return;const pos=o.geometry.getAttribute(`position`);if(!pos)return;
    m.copy(vInv).multiply(o.matrixWorld);const step=Math.max(1,Math.floor(pos.count/40000));
    for(let i=0;i<pos.count;i+=step){p.fromBufferAttribute(pos,i).applyMatrix4(m);if(p.x<mn)mn=p.x;if(p.x>mx)mx=p.x;
      for(const c of C){if(Math.abs(p.x-c.c.x)>c.hw*3+.6)continue;const d=Math.hypot(p.y-c.c.y,p.z-c.c.z);if(d>c.r*2.2+.4||d<c.r*.45)continue;if(c.pts.length<27000)c.pts.push(p.x,p.y,p.z)}}
  });
  this.rfClashPts=C.map(c=>new Float32Array(c.pts));this.rfClashSide=isFinite(mn)?[mn,mx]:null;
  this.rfClashB0=this.body.matrix.clone().invert();
}
rfClash(W,target){
  const g=this.rfClashG||(this.rfClashG=new mu,this.vehicle.add(this.rfClashG),this.rfClashG);
  for(const m of [...g.children]){g.remove(m);m.geometry.dispose()}
  this.rfClashMat||(this.rfClashMat=new Zd({color:0xff3b30,transparent:!0,opacity:.92,depthTest:!1,depthWrite:!1,side:2,toneMapped:!1}));
  const P=this.rfClashPts;if(!P||P.length!==W.length)return[];
  this.vehicle.updateMatrixWorld(!0);const T=this.body.matrix.clone().multiply(this.rfClashB0),q=new Y(),q0=new Y();
  const ax=[];for(const z of W.map(w=>w.v.z).sort((a,b)=>b-a))if(!ax.some(a=>Math.abs(a-z)<.35))ax.push(z);
  const axOf=w=>ax.findIndex(a=>Math.abs(a-w.v.z)<.35)+1;
  const I=W.map(w=>{const v=target(w),k=v?this.rfWheelK(w,v):1,lr=w.loadedRadius>0?w.loadedRadius:w.r,s0=v&&v.originalRadius>0?v.originalRadius/lr:1;
    const c=w.v.clone();if(v)c.y+=v.radius-lr;
    return{w,c,R:w.r*k,hw:(v?(w.repW??w.wd)*k:w.wd)/2,r0:w.r*s0,hw0:w.wd*s0/2,ch:!!v&&(Math.abs(k-s0)>.01||!!w.repW)}});
  const out=[],hit=new Set();
  I.forEach((a,i)=>{if(!a.ch)return;const pts=P[i];let n=0;
    for(let j=0;j<pts.length&&n<3;j+=3){q0.set(pts[j],pts[j+1],pts[j+2]);q.copy(q0).applyMatrix4(T);
      if(Math.abs(q.x-a.c.x)>=a.hw*.97||Math.hypot(q.y-a.c.y,q.z-a.c.z)>=a.R*.97)continue;
      if(Math.abs(q0.x-a.w.v.x)<a.hw0*1.02&&Math.hypot(q0.y-a.w.v.y,q0.z-a.w.v.z)<a.r0*1.02)continue;n++}
    if(n>=3){out.push({t:`body`,a:axOf(a.w)});hit.add(i)}});
  const ov=(ca,cb,ra,rb,ha,hb)=>Math.abs(ca.x-cb.x)<(ha+hb)*.95&&Math.hypot(ca.y-cb.y,ca.z-cb.z)<(ra+rb)*.98;
  for(let i=0;i<I.length;i++)for(let j=i+1;j<I.length;j++){const a=I[i],b=I[j];if(!a.ch&&!b.ch)continue;
    if(ov(a.c,b.c,a.R,b.R,a.hw,b.hw)&&!ov(a.w.v,b.w.v,a.r0,b.r0,a.hw0,b.hw0)){out.push({t:`wheels`,a:axOf(a.w),b:axOf(b.w)});hit.add(i);hit.add(j)}}
  const S=this.rfClashSide;if(S)I.forEach(a=>{if(!a.ch||Math.abs(a.c.x)<.2)return;const edge=a.c.x>0?S[1]:-S[0],o=Math.abs(a.c.x)+a.hw,o0=Math.abs(a.w.v.x)+a.hw0,lim=Math.max(edge,o0);if(o>lim+.03)out.push({t:`out`,a:axOf(a.w),m:o-lim})});
  for(const i of hit){const a=I[i],s=a.c.x>=0?1:-1,m=new uf(new ph(a.R*.9,a.R*1.03,48),this.rfClashMat);m.position.set(a.c.x+s*(a.hw+.012),a.c.y,a.c.z);m.rotation.y=Math.PI/2;m.renderOrder=6;g.add(m)}
  return out;
}
rfWheelK(wheel,value) {''', 'metodos')

# cotas de altura: valor real con la subida de las ruedas
s = rep(s, 'if(!val)return;const other=pts[1-i][0],left=g.x<=other.x;const d=val.v-val.o,ch=Math.abs(d)>1e-4;',
 'if(!val)return;const other=pts[1-i][0],left=g.x<=other.x;const wl=(i?this.rfLift?.r:this.rfLift?.f)||0,ev=val.v+wl,d=ev-val.o,ch=Math.abs(d)>1e-4;', 'cota1')
s = rep(s, '<b>${F(val.v)}</b>', '<b>${F(ev)}</b>', 'cota2')
s = rep(s, '<small>${T(`Original`,`Original`)}: ${F(val.o)}</small></div>`);',
 '<small>${T(`Original`,`Original`)}: ${F(val.o)}</small>${Math.abs(wl)>.005?`<small>${T(`Por las ruedas`,`From the wheels`)}: ${wl>0?`+`:``}${F(wl)}</small>`:``}</div>`);', 'cota3')
open(JS, 'w', encoding='utf8').write(s)

# ---------- rf-app.js ----------
a = open(APP, encoding='utf8').read()
a = rep(a, "${L('Ancho','Width')} <b>${fmt(w.width)} m</b>", "${L('Ancho de agarre','Grip width')} <b>${fmt(w.width)} m</b>", 'pose ancho')
a = rep(a, 'return `<article class="rf-prm${ch ? \' ch\' : \'\'}" data-row="${esc(p.id)}">${head}${body}',
           'return `<article class="rf-prm${ch ? \' ch\' : \'\'}" data-row="${esc(p.id)}">${head}${body}${kind === \'number\' ? liftNote(e, p) : \'\'}', 'paramRow')
a = rep(a, "if (v?.rfReferenceParts?.length",
 "if (RFLIFT.clash.length) h += `<div class=\"n rf-clash-n\">⚠ ${L('Algunas ruedas se tocan o sobresalen (marcadas en rojo).', 'Some wheels touch or stick out (marked in red).')}</div>`;\n  if (v?.rfReferenceParts?.length", 'pose clash')
a = rep(a, "if (window.__RFV) start(); else", r'''
// ---- 7.0.4: subida por ruedas más grandes y aviso de choques ----
var RFLIFT = { f:0, r:0, clash:[] };
const LIFT_F = ['frontSuspensionHeight', 'axleFrontHeight'], LIFT_R = ['rearSuspensionHeight', 'axleRearHeight'], LIFT_S = ['axleSharedHeight'];
function liftOf(id) { return LIFT_F.includes(id) ? RFLIFT.f : LIFT_R.includes(id) ? RFLIFT.r : LIFT_S.includes(id) ? (RFLIFT.f + RFLIFT.r) / 2 : null; }
function liftNote(e, p) {
  const l = liftOf(p.id); if (l == null || Math.abs(l) < .005) return '';
  const v = num(curVal(e, p));
  return `<div class="rf-wlift">${l > 0 ? L('Con las ruedas nuevas el vehículo sube', 'With the new wheels the vehicle rises') : L('Con las ruedas nuevas el vehículo baja', 'With the new wheels the vehicle lowers')} <b>${cmTxt(l)}</b>${isFinite(v) ? ` · ${L('altura real', 'actual height')} <b>${fmt(Math.round((v + l) * 1000) / 1000)} m</b>` : ''}<small>${L('El valor guardado no cambia: el juego ya suma la subida de las ruedas.', 'The saved value does not change: the game already adds the rise from the wheels.')}</small></div>`;
}
function paintLift() {
  const e = S.view === 'ficha' ? entryById(S.sel) : null; if (!e) return;
  for (const p of e.parameters) {
    if (liftOf(p.id) == null) continue;
    const row = document.querySelector(`[data-row="${CSS.escape(p.id)}"]`); if (!row) continue;
    const html = liftNote(e, p); const old = row.querySelector('.rf-wlift');
    if (!html) { old?.remove(); continue; }
    const tmp = document.createElement('div'); tmp.innerHTML = html; const n = tmp.firstElementChild;
    if (old) old.replaceWith(n); else (row.querySelector('.v') ?? row.firstElementChild)?.after(n);
  }
}
function clashText() {
  const seen = new Set(), items = [];
  for (const c of RFLIFT.clash) {
    let k, txt;
    if (c.t === 'wheels') { const [x, y] = [c.a, c.b].sort((m, n) => m - n); k = `w${x}-${y}`;
      txt = x === y ? L(`Las ruedas del eje ${x} se tocan entre sí`, `Wheels on axle ${x} touch each other`) : L(`Las ruedas de los ejes ${x} y ${y} se tocan`, `Wheels on axles ${x} and ${y} touch`); }
    else if (c.t === 'body') { k = `b${c.a}`; txt = L(`Eje ${c.a}: la rueda toca la carrocería o el chasis`, `Axle ${c.a}: the wheel touches the body or chassis`); }
    else { k = `o${c.a}`; txt = L(`Eje ${c.a}: la rueda sobresale del chasis`, `Axle ${c.a}: the wheel sticks out of the chassis`) + ` (${cmTxt(c.m).replace('+', '')})`; }
    if (!seen.has(k)) { seen.add(k); items.push(txt); }
  }
  return items;
}
function paintClash() {
  const d = document.querySelector('.rf-vue-modals .wheel-dialog[open]'); let n = document.getElementById('rf-clash');
  const items = clashText();
  if (!d || !items.length) { n?.remove(); return; }
  if (!n || n.parentNode !== d) { n?.remove(); n = document.createElement('div'); n.id = 'rf-clash'; n.className = 'rf-clash'; const b = d.querySelector('.wheel-body'); b ? d.insertBefore(n, b) : d.appendChild(n); }
  n.innerHTML = `<b>⚠ ${L('Aviso: con estas medidas', 'Warning: with these sizes')}</b><ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul><small>${L('Se marcan en rojo en el visor. No impide guardar: el juego funciona igual, pero las ruedas se verán atravesándose.', 'They are marked in red in the viewer. Saving is still allowed: the game works the same, but the wheels will look like they pass through each other.')}</small>`;
}
addEventListener('rf-wheels-clash', ev => {
  const d = ev.detail; RFLIFT = { f: d?.liftF || 0, r: d?.liftR || 0, clash: d?.clash || [] };
  queueMicrotask(() => { paintLift(); paintClash(); });
});
addEventListener('rf-wheels-open', () => setTimeout(paintClash, 60));
if (window.__RFV) start(); else''', 'bloque 704')
open(APP, 'w', encoding='utf8').write(a)

c = open(CSS, encoding='utf8').read()
if 'rf-wlift' not in c:
    c += '''
/* 7.0.4 · subida por ruedas y aviso de choques */
#rf .rf-wlift{margin:8px 0 2px;padding:7px 10px;border-radius:6px;background:rgba(237,163,49,.10);border:1px solid rgba(237,163,49,.35);color:#f3e2c4;font-size:.86em;line-height:1.45}
#rf .rf-wlift b{color:#ffd397}
#rf .rf-wlift small{display:block;opacity:.72;margin-top:2px}
.wheel-dialog .rf-clash{margin:10px 16px 0;padding:10px 12px;border-radius:8px;background:rgba(255,59,48,.10);border:1px solid rgba(255,90,80,.55);color:#ffd9d5;font-size:13px;line-height:1.45}
.wheel-dialog .rf-clash b{color:#ff8a80}
.wheel-dialog .rf-clash ul{margin:6px 0 6px 18px;padding:0}
.wheel-dialog .rf-clash small{opacity:.8}
#rf .rf-pose .rf-clash-n{color:#ff8a80}
'''
    open(CSS, 'w', encoding='utf8').write(c)
print('OK: parche 7.0.4 aplicado')
