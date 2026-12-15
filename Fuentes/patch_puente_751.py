# Roadforge 7.5.1 · visor 3D: dibuja el puente de los vehículos lanzapuentes (Tayga 6455B, Vostok MU97 Ant)
import sys
p=sys.argv[1]
s=open(p,encoding='utf-8').read()
def rep(old,new):
    global s
    assert s.count(old)==1,(s.count(old),old[:90])
    s=s.replace(old,new)
# 1) caché y firma de get/build con una lista de complementos (puente)
rep('get(e,t,n=[],r=[]){if(!/^[a-z0-9_-]{1,150}$/i.test(e))return Promise.resolve(void 0);let i=`${t??``}:${e}:${JSON.stringify(n)}:${JSON.stringify(r)}`;return this.previews.has(i)||this.previews.set(i,this.build(e,t,n,r).catch(',
    'get(e,t,n=[],r=[],x=[]){if(!/^[a-z0-9_-]{1,150}$/i.test(e))return Promise.resolve(void 0);let i=`${t??``}:${e}:${JSON.stringify(n)}:${JSON.stringify(r)}:${JSON.stringify(x)}`;return this.previews.has(i)||this.previews.set(i,this.build(e,t,n,r,x).catch(')
rep('async build(e,t,n=[],r=[]){this.prepared??=this.prepare()','async build(e,t,n=[],r=[],x=[]){this.prepared??=this.prepare()')
# 2) en build: añadir el puente en su sitio
ADD=r'''for(let ad of x){try{let B=await this.get(ad.model);if(!B)continue;_.push(B.modelUrl);let R=await(0,p.readFile)(new URL(B.modelUrl)),G=B.modelEncoding===`gzip-json`?await Gm(R):R,A=new Sm().parse(JSON.parse(G.toString(`utf8`))),off=[0,0,0];if(ad.armNode){let tn=o.nodes.find(t=>t.name.toLowerCase()===ad.armNode.toLowerCase())?.bindTransform,bg=zm(await this.load(this.models.get(ad.model.toLowerCase()+`.tpl`))),cs=bg.nodes.filter(t=>/^connector_[ab]$/i.test(t.name)&&t.bindTransform);if(tn&&cs.length){let k=[0,1,2].map(i=>cs.reduce((s,t)=>s+t.bindTransform[12+i],0)/cs.length);off=[0,1,2].map(i=>tn[12+i]-k[i])}}A.position.fromArray(off);let del=[];A.traverse(t=>{/^cable/i.test(t.name)&&del.push(t)});for(let t of del)t.parent?.remove(t);A.name=`preview_addon_`+ad.model;A.userData.rfAddon=!0;c.add(A);Object.assign(l,B.materials)}catch(err){console.warn(`Puente ${ad.model}:`,err instanceof Error?err.message:err)}}'''
rep('let v=new pc().setFromObject(c).getSize(new q).toArray(),y=/(?:_track|_chain)$/.test(e);',
    ADD+'let v=new pc().setFromObject(c).getSize(new q).toArray(),y=/(?:_track|_chain)$/.test(e);')
# 3) getPreview: buscar el puente del lanzapuentes
rep('o=await this.compiledPreviews().get(r,void 0,a.wheels,a.tracks),',
    'o=await this.compiledPreviews().get(r,void 0,a.wheels,a.tracks,await this.rfBridgeAddons(e,n,i)),')
M=r'''async rfBridgeAddons(e,n,i){try{if(!/\bprop_bridgelayer\s*=/.test(e))return[];let arm=/\btruckArmBodyName\s*=\s*"([^"]+)"/.exec(e)?.[1],[b]=await st(n.sourcePath,t=>t.startsWith(i)&&/_bridge\.cls$/i.test(t));if(!b)return[];let tpl=this.readStringValue(b.content,[`properties`,`geom`],`nameTpl`);if(!tpl){let ty=/__type\s*=\s*"([a-z0-9_]+)"\s*$/i.exec(b.content.trim())?.[1];if(ty){let[g]=await st(n.sourcePath,t=>/^ssl\/game\//i.test(t)&&t.toLowerCase().endsWith(`/`+ty.toLowerCase()+`.cls`));g&&(tpl=this.readStringValue(g.content,[`properties`,`geom`],`nameTpl`))}}return tpl&&/^[a-z0-9_-]{1,150}$/i.test(tpl)?[{model:tpl,armNode:arm}]:[]}catch(x){console.warn(`Puente:`,x instanceof Error?x.message:x);return[]}}'''
rep('async getPreview(e,t){',M+'async getPreview(e,t){')
open(p,'w',encoding='utf-8').write(s)
print('ok')
