# Roadforge 7.5.1 · issue #23 «Horizon check»: nivelación delante-detrás en el visor 3D.
# Flechas a los lados del vehículo (verdes si está nivelado, rojas si no) y lectura «Nivelación» en la barra de cotas.
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(o,n):
    global s
    assert s.count(o)==1,(s.count(o),o[:80]); s=s.replace(o,n)
rep('this.body.rotation.x=angle;\n','this.body.rotation.x=angle;this.rfPitchInfo={deg:-angle*180/Math.PI,d:front-rear};\n')
rep('  this.rfShowReference(changed);\n','  this.rfLevelShow=changed;\n  this.rfShowReference(changed);\n')
rep('''  this.rfLift={f:0,r:0};dispatchEvent(new CustomEvent(`rf-wheels-clash`,{detail:null}));''',
    '''  this.rfLift={f:0,r:0};this.rfPitchInfo=null;this.rfLevelShow=!1;dispatchEvent(new CustomEvent(`rf-wheels-clash`,{detail:null}));''')
# lectura en la barra de cotas
rep('[T(`Ejes · ruedas`,`Axles · wheels`),`${D.ax.length} · ${nw}`]].map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join(``);',
    '[T(`Ejes · ruedas`,`Axles · wheels`),`${D.ax.length} · ${nw}`],...(this.rfPitchInfo?[[T(`Nivelación (delante-detrás)`,`Level (front-rear)`),this.rfLevelText()]]:[])].map(([a,b])=>`<div><span>${a}</span><b>${b}</b></div>`).join(``);')
M=r'''rfLevelOk(){const p=this.rfPitchInfo;return!p||Math.abs(p.deg)<.1}
rfLevelText(){
  const p=this.rfPitchInfo,T=(a,b)=>this.rfDimsT(a,b);if(!p)return`—`;
  const g=Math.abs(p.deg).toFixed(1).replace(`.`,this.rfState.lang===`en`?`.`:`,`)+`°`,mm=this.rfDimsFmt(Math.abs(p.d));
  if(this.rfLevelOk())return`<span class="rf-lvl-ok">${T(`Nivelado`,`Level`)} · ${g}</span>`;
  return`<span class="rf-lvl-bad">${p.deg>0?T(`Morro arriba`,`Nose up`):T(`Morro abajo`,`Nose down`)} · ${g} · ${p.d>0?T(`delante`,`front`):T(`detrás`,`rear`)} +${mm}</span>`;
}
rfLevelTick(){
  let el=this.rfLevelEl;
  const D=this.rfDim,p=this.rfPitchInfo,show=!!(p&&D?.lb&&!D.lb.isEmpty()&&(this.rfState.dims!==!1||this.rfLevelShow)&&this.body.children.length);
  if(!show){if(el)el.hidden=!0;return}
  if(!el||!el.isConnected){el=document.createElement(`div`);el.className=`rf-level`;el.innerHTML=`<svg></svg><div class="rf-level-tag"></div>`;this.host.appendChild(el);this.rfLevelEl=el}
  const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;
  const lb=D.lb,cx=(lb.min.x+lb.max.x)/2,zc=(lb.min.z+lb.max.z)/2,y0=lb.min.y+(lb.max.y-lb.min.y)*.55,th=this.body.rotation.x,vm=this.vehicle.matrixWorld;
  const P=z=>{const v=new Y(cx,y0-(z-zc)*Math.sin(th),z).applyMatrix4(vm).project(this.camera);return{x:(v.x+1)/2*w,y:(1-v.y)/2*h,ok:v.z<1&&v.z>-1}};
  const lenZ=lb.max.z-lb.min.z,a=P(lb.max.z+Math.max(.35,lenZ*.05)),b=P(lb.min.z-Math.max(.35,lenZ*.05));
  const key=[a.x,a.y,b.x,b.y].map(v=>v.toFixed(1)).join()+`|`+p.deg.toFixed(3)+`|`+this.rfState.lang;
  if(!a.ok||!b.ok||Math.hypot(a.x-b.x,a.y-b.y)<60){el.hidden=!0;return}
  el.hidden=!1;if(this.rfLevelKey===key)return;this.rfLevelKey=key;
  const ok=this.rfLevelOk(),dx=a.x-b.x,dy=a.y-b.y,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,nx=-uy,ny=ux,s=13;
  const head=(q,d)=>{const tx=q.x+ux*d*s,ty=q.y+uy*d*s;return`<path d="M${(q.x-ux*d*2).toFixed(1)} ${(q.y-uy*d*2).toFixed(1)} L${(q.x-ux*d*2+nx*s*.6-ux*d*s*.2).toFixed(1)} ${(q.y-uy*d*2+ny*s*.6-uy*d*s*.2).toFixed(1)} L${tx.toFixed(1)} ${ty.toFixed(1)} L${(q.x-ux*d*2-nx*s*.6-ux*d*s*.2).toFixed(1)} ${(q.y-uy*d*2-ny*s*.6-uy*d*s*.2).toFixed(1)} Z"/>`};
  const seg=(q,d)=>`<line x1="${(q.x-ux*d*46).toFixed(1)}" y1="${(q.y-uy*d*46).toFixed(1)}" x2="${q.x.toFixed(1)}" y2="${q.y.toFixed(1)}"/>`;
  el.className=`rf-level `+(ok?`ok`:`bad`);
  el.querySelector(`svg`).innerHTML=`<line class="g" x1="${b.x.toFixed(1)}" y1="${b.y.toFixed(1)}" x2="${a.x.toFixed(1)}" y2="${a.y.toFixed(1)}"/>`+seg(a,1)+seg(b,-1)+head(a,1)+head(b,-1);
  const tag=el.querySelector(`.rf-level-tag`),g=Math.abs(p.deg).toFixed(1).replace(`.`,this.rfState.lang===`en`?`.`:`,`)+`°`;
  tag.textContent=(ok?`✓ `:``)+g;const tx=a.x+ux*24,ty=a.y+uy*24;tag.style.left=Math.min(Math.max(tx,24),w-24).toFixed(0)+`px`;tag.style.top=Math.min(Math.max(ty-26,4),h-30).toFixed(0)+`px`;
  tag.title=this.rfDimsT(`Nivelación delante-detrás respecto al vehículo de fábrica`,`Front-rear level compared with the factory vehicle`);
}
'''
rep('rfDimsSafe(){try{this.rfDimsTick();this.rfDeclutter()}catch(e){this.rfDimErr||console.warn(`rfDimsTick`,e);this.rfDimErr=1}}',
    M+'rfDimsSafe(){try{this.rfDimsTick();this.rfDeclutter()}catch(e){this.rfDimErr||console.warn(`rfDimsTick`,e);this.rfDimErr=1}try{this.rfLevelTick()}catch(e){this.rfLvlErr||console.warn(`rfLevelTick`,e);this.rfLvlErr=1}}')
open(p,'w',encoding='utf-8').write(s); print('ok nivel')
