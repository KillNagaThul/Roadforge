# Roadforge 7.4.1 — se aplica sobre las Fuentes 7.4.0 (en el sitio).
# Uso: python3 patch_741.py <carpeta Fuentes 7.4.0>   (usa parches/design741.css)
# Arena: el campo del nivel personalizado ya no se borra al escribir (la ventana se refresca cada segundo)
# y el deslizador no salta mientras se arrastra. Botón «Modelo 3D / Carátula original» en verde, con icono.
import sys, os
F = sys.argv[1]
def rd(n): return open(os.path.join(F, n), encoding='utf-8', newline='').read()
def wr(n, s): open(os.path.join(F, n), 'w', encoding='utf-8', newline='').write(s)
def rep(s, a, b, n=1, name=''):
    c = s.count(a)
    if c != n: raise SystemExit(f'{name}: se esperaban {n} apariciones y hay {c}:\n{a[:160]}')
    return s.replace(a, b)

s = rd('index-xm3nOg0u.js')
# El refresco de cada segundo no pisa el valor mientras se edita.
s = rep(s, "o.value||(k.value=Number(t.custom)||1)", "o.value||globalThis.__rfSandEd||(k.value=Number(t.custom)||1)", name='poll guard')
# Texto mientras se aplica (antes decía «Guardando paquete…»).
s = rep(s, "W(`strong`,null,L(o.value?e.t(`saving`):a.value?a.value.active?",
        "W(`strong`,null,L(o.value?(e.t(`sandModeLabel`)===`DUMP TRUCKS`?`Applying…`:`Aplicando…`):a.value?a.value.active?", name='busy text')
# −/+ y flechas: cambian al momento y se aplican 0,45 s después del último pulso (no se pierden clics).
def bump(delta):
    return ("{let v=Math.round(Math.max(.5,Math.min(1.6,Number(k.value)+(" + delta + ")))*100)/100;k.value=v;globalThis.__rfSandEd=1;clearTimeout(globalThis.__rfSandT);"
            "globalThis.__rfSandT=setTimeout(()=>{globalThis.__rfSandEd=0;d({custom:k.value})},450)}")
old_minus = "onClick:()=>{let v=Math.round(Math.max(.5,Math.min(1.6,Number(k.value)+(-.05)))*100)/100;k.value=v;d({custom:v})}},`−`,8,[`disabled`])"
s = rep(s, old_minus, "onClick:()=>" + bump("-.05") + "},`−`,8,[`disabled`])", name='minus')
old_plus = "onClick:()=>{let v=Math.round(Math.max(.5,Math.min(1.6,Number(k.value)+(.05)))*100)/100;k.value=v;d({custom:v})}},`+`,8,[`disabled`])"
s = rep(s, old_plus, "onClick:()=>" + bump(".05") + "},`+`,8,[`disabled`])", name='plus')
s = rep(s, "W(`button`,{type:`button`,class:`button button--secondary rf-sandstep`,disabled:o.value,", "W(`button`,{type:`button`,class:`button button--secondary rf-sandstep`,", n=2, name='steps enabled')
s = rep(s, "},`−`,8,[`disabled`])", "},`−`)", name='minus flags')
s = rep(s, "},`+`,8,[`disabled`])", "},`+`)", name='plus flags')
# Deslizador: mientras se arrastra no lo mueve el refresco.
s = rep(s, "onInput:e=>k.value=Number(e.target.value),onChange:e=>d({custom:Number(e.target.value)}),\nonKeydown".replace('\n',''),
        "onPointerdown:()=>{globalThis.__rfSandEd=1},onInput:e=>{globalThis.__rfSandEd=1;k.value=Number(e.target.value)},onChange:e=>{clearTimeout(globalThis.__rfSandT);globalThis.__rfSandEd=0;d({custom:Number(e.target.value)})},onKeydown", name='range')
s = rep(s, "onKeydown:e=>{if(![`ArrowLeft`,`ArrowRight`,`ArrowUp`,`ArrowDown`].includes(e.key))return;e.preventDefault();let v=Math.round(Math.max(.5,Math.min(1.6,Number(k.value)+(e.key===`ArrowLeft`||e.key===`ArrowDown`?-.05:.05)))*100)/100;k.value=v;d({custom:v})}},null,40,[`value`,`disabled`]),",
        "onKeydown:e=>{if(![`ArrowLeft`,`ArrowRight`,`ArrowUp`,`ArrowDown`].includes(e.key))return;e.preventDefault();" + bump("e.key===`ArrowLeft`||e.key===`ArrowDown`?-.05:.05") + "}},null,40,[`value`,`disabled`]),", name='range keys')
# Campo para escribir: Vue ya no le reescribe el valor mientras tiene el foco; se aplica al pulsar Intro o al salir.
a = s.index("W(`input`,{type:`text`,inputmode:`decimal`,class:`rf-sandnum`")
b = s.index("},null,40,[`value`,`disabled`,`aria-label`])", a) + len("},null,40,[`value`,`disabled`,`aria-label`])")
num = ("W(`input`,{type:`text`,inputmode:`decimal`,class:`rf-sandnum`,disabled:o.value,\"aria-label\":e.t(`sandLvl_custom`),"
       "onVnodeMounted:v=>{v.el.value=Number(k.value).toFixed(2)},"
       "onVnodeUpdated:v=>{document.activeElement!==v.el&&(v.el.value=Number(k.value).toFixed(2))},"
       "onFocus:e=>{globalThis.__rfSandEd=1;e.target.select()},"
       "onInput:e=>{let v=Number(String(e.target.value).replace(`,`,`.`));Number.isFinite(v)&&v>=.5&&v<=1.6&&(k.value=v)},"
       "onBlur:e=>{globalThis.__rfSandEd=0;let v=Number(String(e.target.value).replace(`,`,`.`));v=Number.isFinite(v)?Math.round(Math.max(.5,Math.min(1.6,v))*100)/100:Number(a.value?.custom)||1;e.target.value=v.toFixed(2);k.value=v;Math.abs(v-(Number(a.value?.custom)||0))>.001&&d({custom:v})},"
       "onKeydown:e=>{if(e.key===`Enter`){e.target.blur();return}if(e.key===`Escape`){e.target.value=(Number(a.value?.custom)||1).toFixed(2);e.target.blur();return}"
       "if(e.key!==`ArrowUp`&&e.key!==`ArrowDown`)return;e.preventDefault();let v=Number(String(e.target.value).replace(`,`,`.`));Number.isFinite(v)||(v=Number(k.value));"
       "v=Math.round(Math.max(.5,Math.min(1.6,v+(e.key===`ArrowDown`?-.05:.05)))*100)/100;k.value=v;e.target.value=v.toFixed(2)}"
       "},null,8,[`disabled`,`aria-label`])")
s = s[:a] + num + s[b:]
wr('index-xm3nOg0u.js', s)

# Estilos: botón verde de la vista.
s = rd('rf-themes.css')
if '7.4.1' not in s: s += '\n' + rd('parches/design741.css')
wr('rf-themes.css', s)
for n in ('package.json', 'instalar.nsi'):
    s = rd(n); s = s.replace('7.4.0', '7.4.1'); wr(n, s)
