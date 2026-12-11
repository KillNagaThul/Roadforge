const fs=require('fs'),path=require('path'),acorn=require('acorn');
module.exports=function(indexPath){
  const s=fs.readFileSync(indexPath,'utf8');
  const a=s.indexOf('Dh=class{')+3;
  let node=acorn.parseExpressionAt(s,a,{ecmaVersion:'latest'}); if(node.type==='SequenceExpression')node=node.expressions[0];
  const cls=s.slice(node.start,node.end);
  const rfOriginal=require(path.join(path.dirname(indexPath),'rf-original-values.cjs'));
  const stub=new Proxy(function(){},{get:()=>stub,apply:()=>undefined});
  return new Function('rfOriginal','d','p','l','f','m','_h','hh','gh','st','ct','Th','Eh','require','return ('+cls+')')(rfOriginal,path,stub,{app:{getPath:()=>'/tmp',getVersion:()=>'x'}},fs,stub,'',x=>x,x=>x,stub,stub,[],[],require);
};
