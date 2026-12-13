import struct, json, hashlib, sys
def read(path):
    d=open(path,'rb').read()
    a,b,c,n=struct.unpack('<4I',d[:16])
    hdr=json.loads(d[16:16+n].decode())
    base=8+b
    return hdr,d,base
def walk(node,prefix=''):
    for k,v in node.get('files',{}).items():
        p=prefix+k
        if 'files' in v: yield from walk(v,p+'/')
        else: yield p,v
def integrity(data):
    BS=4*1024*1024
    return {"algorithm":"SHA256","hash":hashlib.sha256(data).hexdigest(),"blockSize":BS,
            "blocks":[hashlib.sha256(data[i:i+BS]).hexdigest() for i in range(0,max(1,len(data)),BS)]}
def write(path,hdr,d,base,repl):
    out=bytearray(); off=0
    def rec(node,prefix=''):
        nonlocal off
        for k,v in node.get('files',{}).items():
            p=prefix+k
            if 'files' in v: rec(v,p+'/'); continue
            if v.get('unpacked') or 'link' in v: continue
            data=repl.get(p)
            if data is None: data=d[base+int(v['offset']):base+int(v['offset'])+v['size']]
            elif 'integrity' in v: v['integrity']=integrity(data)
            v['offset']=str(off); v['size']=len(data); out.extend(data); off+=len(data)
    rec(hdr)
    js=json.dumps(hdr,separators=(',',':')).encode()
    pad=(4-len(js)%4)%4
    pick=struct.pack('<2I',4+len(js)+pad,len(js))+js+b'\0'*pad
    head=struct.pack('<2I',4,len(pick))+pick
    open(path,'wb').write(head+out)
if __name__=='__main__':
    hdr,d,base=read(sys.argv[1])
    for p,v in walk(hdr):
        if any(s in p for s in sys.argv[2:]): print(p,v.get('size'),'integrity' in v, v.get('unpacked'))
