import * as ResEdit from 'resedit';
import * as PELibrary from 'pe-library';
import fs from 'fs';
const [,, exePath, icoPath, ver] = process.argv;
const exe = PELibrary.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
const res = PELibrary.NtExecutableResource.from(exe);
const iconFile = ResEdit.Data.IconFile.from(fs.readFileSync(icoPath));
const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
console.log('grupos de icono existentes:', groups.map(g => g.id));
const id = groups.length ? groups[0].id : 1, lang = groups.length ? groups[0].lang : 1033;
ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, id, lang, iconFile.icons.map(i => i.data));
const vi = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
if (vi.length && ver) {
  const v = vi[0]; const [a,b,c] = ver.split('.').map(Number);
  v.setFileVersion(a,b,c,0, 1033); v.setProductVersion(a,b,c,0, 1033);
  v.setStringValues({ lang: 1033, codepage: 1200 }, { ProductName: 'Roadforge', FileDescription: 'Roadforge', CompanyName: 'TCN Design Studio (uso personal)', ProductVersion: ver, FileVersion: ver });
  v.outputToResourceEntries(res.entries);
}
res.outputResource(exe);
fs.writeFileSync(exePath, Buffer.from(exe.generate()));
console.log('icono y versión aplicados a', exePath);
