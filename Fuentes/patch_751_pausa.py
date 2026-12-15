# Roadforge 7.5.1 · el visor 3D arranca en pausa (mejor rendimiento); el botón ▶ lo pone en marcha.
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(o,n):
    global s
    assert s.count(o)==1,(s.count(o),o[:80]); s=s.replace(o,n)
rep('a=B(!matchMedia(`(prefers-reduced-motion: reduce)`).matches),o=B(!1),s=B(!1)','a=B(!!globalThis.__rfMotionOn),o=B(!1),s=B(!1)')
# si se pulsa ▶ se recuerda mientras Roadforge siga abierto; al abrirlo de nuevo vuelve a empezar en pausa
rep('function p(){a.value=!a.value,l&&(l.moving=a.value&&!s.value)}','function p(){a.value=!a.value,globalThis.__rfMotionOn=a.value,l&&(l.moving=a.value&&!s.value)}')
rep('moving=!matchMedia(`(prefers-reduced-motion: reduce)`).matches;canTravel=!0;','moving=!1;canTravel=!0;')
open(p,"w",encoding="utf-8").write(s); print("ok")

# 7.5.1 · quitar el botón «Encuadrar» (⤢) de la barra del visor (ya está abajo) y botón ▶/Ⅱ más grande con clase propia
s=open(p,encoding='utf-8').read()
rep('W(`button`,{class:`fit-camera`,title:e.t(`resetCamera`),"aria-label":e.t(`resetCamera`),onClick:u[1]||=e=>V(l)?.resetCamera()},`⤢`,8,$S),','')
rep('(H(),U(`button`,{key:2,"aria-label":e.t(a.value?`pauseMotion`:`resumeMotion`),title:e.t(a.value?`pauseMotion`:`resumeMotion`),onClick:p},L(a.value?`Ⅱ`:`▶`),9,QS))',
    '(H(),U(`button`,{key:2,class:`rf-motion`,"aria-label":e.t(a.value?`pauseMotion`:`resumeMotion`),title:e.t(a.value?`pauseMotion`:`resumeMotion`),onClick:p},L(a.value?`❚❚`:`▶`),9,QS))')
open(p,'w',encoding='utf-8').write(s); print('ok botones')
