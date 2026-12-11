# Roadforge 7.3.3 — se aplica sobre las Fuentes 7.3.2 (en el sitio).
# Uso: python3 patch_733.py <carpeta Fuentes 7.3.2>
# Partidas: recuentos de objetivos como el juego y edificios con el estado real de su objetivo.
# Arena sin peso en la ventana Arena infinita. Antes: copiar parches/rf-731.cjs a las Fuentes; después: node gen_ref_731.cjs <PAK de fábrica> <Fuentes>.
import sys, os

F = sys.argv[1]
def rd(n): return open(os.path.join(F, n), encoding='utf-8', newline='').read()
def wr(n, s): open(os.path.join(F, n), 'w', encoding='utf-8', newline='').write(s)
def rep(s, a, b, n=1, name=''):
    c = s.count(a)
    if c != n: raise SystemExit(f'{name}: se esperaban {n} apariciones y hay {c}:\n{a[:160]}')
    return s.replace(a, b)

# ------------------------------------------------------------------ index.cjs (lectura del mapa, maps72)
s = rd('index.cjs')
s = rep(s, "let obj=null,req=null,levelOk=!1;", "let obj=null,req=null,levelOk=!1,ost={};", name='ost')
s = rep(s, "obj={main:cnt(steps,x=>x.isMain),side:cnt(steps,x=>!x.isMain),done:cnt(steps,()=>!0),substeps:cnt(tasks,()=>!0)};const rs=Object.values(r?.SslValue?.states??{});req=[rs.filter(x=>x?.isFinished).length,rs.length]",
        # Como el juego: «Objetivos completados» = objetivos normales; «Secundarios» = opcionales;
        # una petición de infraestructura cuenta como hecha si ella o su objetivo están terminados.
        "ost=o?.SslValue?.state??{};obj={main:cnt(steps,x=>x.isMain),side:cnt(steps,x=>x.isOptional&&!x.isMain),done:cnt(steps,x=>!x.isMain&&!x.isOptional),substeps:cnt(tasks,()=>!0)};const rse=Object.entries(r?.SslValue?.states??{});req=[rse.filter(([k,x])=>x?.isFinished||ost[k]?.isFinished).length,rse.length]", name='counts')
s = rep(s, "const b=(doc.buildings?.[id]??[]).map((x,i)=>({i,lib:String(x.libName||``),name:humanB(x.libName||x.name),done:!!x.isDone,discovered:!!x.isDiscovered,base:!!x.isPlayerBase}));",
        "const rfBObj=(S,n)=>{const m=/__(Objective_\\d+|Additional_Objective_\\d+|MAIN_\\d+)__/.exec(String(n||``));if(!m)return null;const k=Object.keys(S).find(k=>S[k]?.$type===`ObjectiveSaveDescCurrentStep`&&(k===m[1]||k.startsWith(m[1]+`_`)));if(!k)return null;const v=S[k];return{key:k,state:v.isFinished?`done`:v.wasAlreadyActivated?`active`:`pending`}};"
        "const b=(doc.buildings?.[id]??[]).map((x,i)=>({i,lib:String(x.libName||``),name:humanB(x.libName||x.name),done:!!x.isDone,discovered:!!x.isDiscovered,base:!!x.isPlayerBase,obj:rfBObj(ost,x.name)}));", name='bld obj')
wr('index.cjs', s)

# ------------------------------------------------------------------ rf-app.js (sección Edificios)
s = rd('rf-app.js')
a = s.index("  const bed = S.save?.bEdits?.[x.id] || {};")
b = s.index("  return `<div class=\"rf-mapd\">", a)
new = r'''  const bed = S.save?.bEdits?.[x.id] || {};
  const blds = (inf?.buildings || []).map((b, i) => { const ix = b.i ?? i, ed = bed[ix]; return { ...b, i: ix, discovered: ed?.discovered ?? b.discovered }; });
  const bdone = blds.filter(b => b.discovered).length;
  const OBJ = { done: 3, active: 2, pending: 1 };
  const grp = new Map(); for (const b of blds) { const k = b.lib || b.name; const g = grp.get(k) || { name: b.name, lib: b.lib, n: 0, disc: 0, base: false, objs: [] }; g.n++; if (b.discovered) g.disc++; if (b.base) g.base = true; if (b.obj) g.objs.push(b.obj); grp.set(k, g); }
  for (const g of grp.values()) g.st = !g.objs.length ? null : g.objs.every(o => o.state === 'done') ? 'done' : g.objs.some(o => o.state !== 'pending') ? 'active' : 'pending';
  const gl = [...grp.values()].sort((a, b) => (b.base - a.base) || ((OBJ[b.st] ?? 0) - (OBJ[a.st] ?? 0)) || (a.disc === a.n) - (b.disc === b.n) || a.name.localeCompare(b.name));
  const stTxt = g => g.st === 'done' ? L('Objetivo terminado', 'Objective done') : g.st === 'active' ? L('Objetivo en curso', 'Objective in progress') : g.st === 'pending' ? L('Objetivo pendiente', 'Objective pending') : g.disc ? L('Descubierto', 'Discovered') : L('Sin descubrir', 'Undiscovered');
  const bl = !inf ? '' : gl.length ? `<div class="rf-blds">${gl.map(g => { const ok = g.st === 'done'; return `<div class="rf-bld rf-plate${ok ? ' ok' : g.disc ? '' : ' unk'}"><span class="ic">${g.base ? SV_ICO.base : SV_ICO.bld}</span><b title="${esc(g.lib)}">${esc(g.name)}${g.n > 1 ? ` <em>×${g.n}</em>` : ''}</b><small>${esc(stTxt(g))}${g.base ? ' · ' + esc(L('Base', 'Base')) : ''}</small><span class="rf-bldtg"><button type="button" class="${g.disc === g.n ? 'on' : ''}" data-act="bld" data-v="${esc(x.id)}" data-x="${esc(g.lib || g.name)}" data-k="discovered" aria-pressed="${g.disc === g.n}">${esc(L('Descubierto', 'Discovered'))}${g.n > 1 && g.disc && g.disc < g.n ? ` ${g.disc}/${g.n}` : ''}</button></span></div>`; }).join('')}</div>` : `<p class="rf-sub">${esc(L('No hay edificios guardados en este mapa.', 'No buildings saved on this map.'))}</p>`;
'''
s = s[:a] + new + s[b:]
s = rep(s, "${esc(L('terminados · editable (experimental)', 'done · editable (experimental)'))}", "${esc(L('descubiertos · «Descubierto» editable (experimental)', 'discovered · “Discovered” editable (experimental)'))}", name='bld header')
s = rep(s, "${esc(L('Experimental: marca edificios como descubiertos o terminados. Al guardar se hace copia de la partida. Comprueba en el juego que el mapa responde como esperas.', 'Experimental: mark buildings as discovered or done. Saving backs up the save first. Check in the game that the map behaves as expected.'))}",
        "${esc(L('El estado de cada edificio sale de su objetivo en el mapa, igual que en el juego, y no se cambia aquí. Solo «Descubierto» es editable (experimental): al guardar se hace copia de la partida.', 'Each building\\'s status comes from its map objective, as in the game, and is not changed here. Only “Discovered” is editable (experimental): saving backs up the save first.'))}", name='bld note')
s = rep(s, "    if (key === 'done' && next) c.discovered = true;\n    if (key === 'discovered' && !next) c.done = false;\n", "", name='bld coupling')
s = rep(s, "    case 'bld': return svBuildingToggle(v, el.dataset.x, el.dataset.k);", "    case 'bld': return el.dataset.k === 'discovered' ? svBuildingToggle(v, el.dataset.x, 'discovered') : undefined;", name='bld act')
s = rep(s, "  const cur = ({ b, ix }) => ({ done: ed[ix]?.done ?? b.done, discovered: ed[ix]?.discovered ?? b.discovered });",
        "  const cur = ({ b, ix }) => ({ done: b.done, discovered: ed[ix]?.discovered ?? b.discovered });", name='bld cur')
wr('rf-app.js', s)

# ------------------------------------------------------------------ 7.3.3: arena sin peso (ventana Arena infinita)
s = rd('index.cjs')
s = rep(s, "async setUnlimited(e){",
        "async rfSandWeight(on){if(this.changingFiles)return{ok:!1,message:this.settings.locale===`en`?`Wait for the current edit to finish.`:`Espera a que termine la edición actual.`};this.changingFiles=!0;try{const items=[...this.catalog.values()].filter(t=>t.sourceType===`pak`&&this.isTrustedItem(t)&&t.entry.parameters.some(p=>p.id===`rfSandMass`&&!p.referenceMissing&&typeof p.original==`number`));if(!items.length)return{ok:!0,count:0};const sig=await this.fileSignature(items[0].sourcePath),src=await this.readTargetSources(items),list=[];for(const it of items){const p=it.entry.parameters.find(p=>p.id===`rfSandMass`),spec=it.specs.get(`rfSandMass`);let r=src.get(it.entry.id);const target=on?Math.max(1,Math.round(p.original*.05)):p.original;if(this.readParameterValue(r,spec)===target)continue;const orig={...this.settings.originalValues[it.entry.id]};orig.rfSandMass??=p.original;r=this.replaceParameterValue(r,spec,target,it.entry.id);list.push({item:it,source:r,originals:orig})}await this.writeTargetSources(list,sig);for(const e of list)this.settings.originalValues[e.item.entry.id]=e.originals,this.settings.editedAt[e.item.entry.id]=Date.now();await this.persistSettings();await this.scan();return{ok:!0,count:list.length}}catch(e){return{ok:!1,message:e instanceof Error?e.message:String(e)}}finally{this.changingFiles=!1}}async setUnlimited(e){", name='sand weight fn')
s = rep(s, "if(typeof a.active===`boolean`)send(a.active?`on`:`off`);await wait(250);return{ok:!0}}",
        "if(typeof a.weightless===`boolean`){const r=await m.rfSandWeight(a.weightless);if(!r.ok)return r}if(typeof a.active===`boolean`)send(a.active?`on`:`off`);await wait(250);return{ok:!0}}", name='sand set')
s = rep(s, "async function status(m){start();syncLang(m);try{await legacyCheck(m)}catch{}const c=loadCfg();\n return{",
        "async function status(m){start();syncLang(m);try{await legacyCheck(m)}catch{}const c=loadCfg();let weightless=!1,sandTrucks=0;try{for(const t of m.catalog.values()){const p=t.entry.parameters.find(p=>p.id===`rfSandMass`&&!p.referenceMissing);if(p){sandTrucks++;typeof p.original==`number`&&p.value<p.original&&(weightless=!0)}}}catch{}\n return{weightless,sandTrucks,", name='sand status')
wr('index.cjs', s)

s = rd('index-xm3nOg0u.js')
s = rep(s, "W(`span`,null,L(e.t(`sandVoice`)),1)])]),",
        "W(`span`,null,L(e.t(`sandVoice`)),1)])]),W(`section`,null,[W(`strong`,null,L(e.t(`rfSandWeightless`)),1),W(`p`,null,L(e.t(`rfSandWeightlessHelp`)),1),W(`label`,{style:S},[W(`input`,{type:`checkbox`,checked:!!a.value?.weightless,disabled:o.value||!a.value||!a.value.sandTrucks,onChange:e=>d({weightless:e.target.checked})},null,40,[`checked`,`disabled`]),W(`span`,null,L(e.t(`rfSandWeightlessOn`)),1)])]),", name='sand ui')
wr('index-xm3nOg0u.js', s)

s = rd('rf-app.js')
s = rep(s, "  rfSteerHelp: [", "  rfSandWeightless: ['Arena sin peso', 'Weightless sand'],\n  rfSandWeightlessHelp: ['La caja llena pesa casi nada (5 % de su peso normal) en todos los volquetes, para que los de orugas puedan girar sobre sí mismos. Cierra RoadCraft antes de cambiarlo. Al desmarcarlo vuelve el peso original.', 'A full bed weighs almost nothing (5% of its normal weight) on every dump truck, so tracked ones can turn on the spot. Close RoadCraft before changing it. Unticking it restores the original weight.'],\n  rfSandWeightlessOn: ['Quitar el peso de la arena en todos los volquetes', 'Remove sand weight on all dump trucks'],\n  rfSandMass: ['Masa de la carga de arena', 'Sand load mass'],\n  rfSteerHelp: [", name='sand labels')
s = rep(s, "const g = new Map(); for (const p of e.parameters) { if (p.id === 'infiniteSand') continue;", "const g = new Map(); for (const p of e.parameters) { if (p.id === 'infiniteSand' || p.id === 'rfSandMass') continue;", name='hide sand mass')
wr('rf-app.js', s)

for n in ('package.json', 'instalar.nsi'):
    s = rd(n); s = s.replace('7.3.2', '7.3.3'); wr(n, s)
print('Roadforge 7.3.3: parches aplicados.')
