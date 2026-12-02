# Roadforge 7.0.2 · ajustes de equipo de trabajo (grúa, brazos articulados, winch e imán)
# Uso: python3 patch_equipo_702.py <index.cjs> <index-xm3nOg0u.js>
# Falla con un aviso si el código de partida no coincide con la 7.0.1.
import sys

def once(s, old, new, what):
    n = s.count(old)
    if n != 1:
        sys.exit(f'ERROR: «{what}» aparece {n} veces (se esperaba 1). El código de partida no es la 7.0.1.')
    return s.replace(old, new)

SPD = 'factors:[1.05,1.1,1.2],safeFactors:[.5,3],rfPrec:4'
LEN = 'factors:[1.05,1.1,1.2],safeFactors:[.5,4],rfPrec:4'
FRC = 'factors:[1.05,1.1,1.2],safeFactors:[.5,4],rfPrec:4'
MAG = 'factors:[1.05,1.1,1.2],safeFactors:[.5,5],rfPrec:4'
P = lambda *a: '[' + ','.join(f'`{x}`' for x in ('properties',) + a) + ']'
CC = lambda i: P('prop_truck_constraint_view', f'controllableConstraints[{i}]')

SPECS = ',' + ','.join([
    # Grúas con brazo inverso (Voron 3327, Vostok ETV89, EPEC, forwarders…)
    f'{{id:`rfCraneSpeedXZ`,path:{P("prop_ik")},field:`movementspeedXZ`,labelKey:`rfCraneSpeedXZ`,helpKey:`rfCraneSpeedXZHelp`,groupKey:`workEquipment`,unit:`m/s`,{SPD}}}',
    f'{{id:`rfCraneSpeedY`,path:{P("prop_ik")},field:`movementspeedY`,labelKey:`rfCraneSpeedY`,helpKey:`rfCraneSpeedYHelp`,groupKey:`workEquipment`,unit:`m/s`,{SPD}}}',
    f'{{id:`rfCraneHinge`,path:{P("prop_ik","ikSystem")},field:`maxHingeConstraintVelocityInDegPerSecond`,labelKey:`rfCraneHinge`,helpKey:`rfCraneHingeHelp`,groupKey:`workEquipment`,unit:`°/s`,{SPD}}}',
    f'{{id:`rfCraneTelescope`,path:{P("prop_ik","ikSystem")},field:`maxPrismaticConstraintVelocity`,labelKey:`rfCraneTelescope`,helpKey:`rfCraneTelescopeHelp`,groupKey:`workEquipment`,unit:`m/s`,{SPD}}}',
    # Brazos articulados con motor (MAG240, topadoras, volquetes, grúas torre, mulcher…)
    f'{{id:`rfJointRot`,path:{P("prop_truck_constraint_view","controllableConstraints[*]")},field:`angularSpeed`,labelKey:`rfJointRot`,helpKey:`rfJointRotHelp`,groupKey:`workEquipment`,unit:`°/s`,rfWild:!0,linkedProportional:!0,linkedParameters:[' + ','.join(f'{{path:{CC(i)},field:`angularSpeed`}}' for i in range(8)) + f'],{SPD}}}',
    f'{{id:`rfJointLin`,path:{P("prop_truck_constraint_view","controllableConstraints[*]")},field:`speed`,labelKey:`rfJointLin`,helpKey:`rfJointLinHelp`,groupKey:`workEquipment`,unit:`m/s`,rfWild:!0,linkedProportional:!0,linkedParameters:[' + ','.join(f'{{path:{CC(i)},field:`speed`}}' for i in range(8)) + f'],{SPD}}}',
    # Cable de las grúas
    f'{{id:`rfCraneCable`,path:{P("prop_truck_crane_rb","winch")},field:`maxLength`,labelKey:`rfCraneCable`,helpKey:`rfCraneCableHelp`,groupKey:`workEquipment`,unit:`m`,{LEN},linkedProportional:!0,linkedParameters:[{{path:{P("prop_truck_view_mobile_crane_controller","winchController")},field:`craneZoneMaxLenght`}},{{path:{P("prop_truck_view_tower_crane_controller","winchController")},field:`craneZoneMaxLenght`}}]}}',
    f'{{id:`rfCraneCableStrength`,path:{P("prop_truck_crane_rb","winch")},field:`strength`,labelKey:`rfCraneCableStrength`,helpKey:`rfCraneCableStrengthHelp`,groupKey:`workEquipment`,{FRC}}}',
    f'{{id:`rfCraneZone`,path:{P("prop_truck_view_mobile_crane_controller","winchController")},field:`craneZoneRadius`,labelKey:`rfCraneZone`,helpKey:`rfCraneZoneHelp`,groupKey:`workEquipment`,unit:`m`,{SPD},linkedProportional:!0,linkedParameters:[{{path:{P("prop_truck_view_mobile_crane_controller","winchController","scannerShape")},field:`radius`}}]}}',
    # Winch del camión
    f'{{id:`rfWinchLength`,path:{P("prop_truck_view_winch_controller","winch")},field:`maxLength`,labelKey:`rfWinchLength`,helpKey:`rfWinchLengthHelp`,groupKey:`workEquipment`,unit:`m`,{LEN}}}',
    f'{{id:`rfWinchForce`,path:{P("prop_truck_view_winch_controller","winch")},field:`pullStrength`,labelKey:`rfWinchForce`,helpKey:`rfWinchForceHelp`,groupKey:`workEquipment`,unit:`kN`,displayScale:.001,{FRC}}}',
    f'{{id:`rfWinchSpeed`,path:{P("prop_truck_view_winch_controller")},field:`winchPullSpeed`,labelKey:`rfWinchSpeed`,helpKey:`rfWinchSpeedHelp`,groupKey:`workEquipment`,unit:`m/s`,{LEN}}}',
    # Imán (EPEC MAG240): valores del juego si el vehículo no los trae escritos
    f'{{id:`rfMagnetLoad`,path:{P("prop_truck_magnetic_crane")},field:`maxMagnetizedLoadRatio`,labelKey:`rfMagnetLoad`,helpKey:`rfMagnetLoadHelp`,groupKey:`workEquipment`,unit:`%`,displayScale:100,rfDefault:20,{MAG}}}',
    f'{{id:`rfMagnetHold`,path:{P("prop_truck_magnetic_crane")},field:`breakConstraintThreshold`,labelKey:`rfMagnetHold`,helpKey:`rfMagnetHoldHelp`,groupKey:`workEquipment`,unit:`kN`,displayScale:.001,rfDefault:5.6,{MAG}}}',
])

T = {
 'es': {
  'rfCraneSpeedXZ': 'Grúa: velocidad de giro y alcance',
  'rfCraneSpeedXZHelp': 'Velocidad con la que la grúa gira y lleva el brazo hacia fuera o hacia dentro (movementspeedXZ). Si no acelera lo suficiente, sube también «Grúa: límite de las articulaciones».',
  'rfCraneSpeedY': 'Grúa: velocidad vertical (despliegue)',
  'rfCraneSpeedYHelp': 'Velocidad con la que el brazo sube y baja, y con la que pasa de plegado a desplegado (movementspeedY).',
  'rfCraneHinge': 'Grúa: límite de las articulaciones',
  'rfCraneHingeHelp': 'Giro máximo por segundo de las articulaciones del brazo. Si subes las velocidades de la grúa y no se nota, sube también este límite.',
  'rfCraneTelescope': 'Grúa: velocidad del brazo telescópico',
  'rfCraneTelescopeHelp': 'Velocidad máxima con la que el brazo se alarga y se recoge.',
  'rfJointRot': 'Brazos articulados: velocidad de giro',
  'rfJointRotHelp': 'Acelera a la vez todas las articulaciones con motor (cabina giratoria, brazos, pala, caja del volquete…) y mantiene la proporción entre ellas. Un valor negativo solo indica el sentido de giro.',
  'rfJointLin': 'Brazos articulados: velocidad de desplazamiento',
  'rfJointLinHelp': 'Acelera a la vez los movimientos en línea recta, como el carro y los raíles de las grúas pórtico.',
  'rfCraneCable': 'Grúa: longitud del cable',
  'rfCraneCableHelp': 'Longitud máxima del cable de la grúa. También amplía en la misma proporción la longitud de la zona de enganche.',
  'rfCraneCableStrength': 'Grúa: fuerza del cable',
  'rfCraneCableStrengthHelp': 'Firmeza con la que el cable sujeta la carga. Con valores muy altos la carga puede dar tirones.',
  'rfCraneZone': 'Grúa: radio de la zona de enganche',
  'rfCraneZoneHelp': 'Radio del círculo del suelo en el que la grúa busca objetos que enganchar.',
  'rfWinchLength': 'Winch: alcance del cable',
  'rfWinchLengthHelp': 'Distancia máxima a la que llega el cable del winch.',
  'rfWinchForce': 'Winch: fuerza de tiro',
  'rfWinchForceHelp': 'Fuerza con la que el winch tira del vehículo o del objeto enganchado.',
  'rfWinchSpeed': 'Winch: velocidad de recogida',
  'rfWinchSpeedHelp': 'Velocidad con la que el winch recoge el cable.',
  'rfMagnetLoad': 'Imán: carga libre máxima',
  'rfMagnetLoadHelp': 'Porcentaje del peso del camión que el imán levanta sin inclinar la grúa. Las cargas más pesadas también se pegan, pero inclinan la grúa. Si el vehículo no trae este valor, se parte del valor del juego (20 %). El imán no tiene radio de atracción: se pega a lo que toca.',
  'rfMagnetHold': 'Imán: fuerza de sujeción',
  'rfMagnetHoldHelp': 'Fuerza máxima antes de que la carga se suelte del imán. Valor del juego: 5,6 kN.',
 },
 'en': {
  'rfCraneSpeedXZ': 'Crane: slewing and reach speed',
  'rfCraneSpeedXZHelp': 'How fast the crane slews and moves the boom in and out (movementspeedXZ). If it does not speed up enough, also raise «Crane: joint limit».',
  'rfCraneSpeedY': 'Crane: vertical speed (unfolding)',
  'rfCraneSpeedYHelp': 'How fast the boom rises and lowers, and unfolds from its stowed position (movementspeedY).',
  'rfCraneHinge': 'Crane: joint limit',
  'rfCraneHingeHelp': 'Maximum rotation per second of the boom joints. If raising the crane speeds makes no difference, raise this limit too.',
  'rfCraneTelescope': 'Crane: telescopic boom speed',
  'rfCraneTelescopeHelp': 'Maximum speed at which the boom extends and retracts.',
  'rfJointRot': 'Articulated arms: rotation speed',
  'rfJointRotHelp': 'Speeds up every motorised joint at once (rotating cab, arms, blade, dump body…) keeping their proportions. A negative value only shows the direction of rotation.',
  'rfJointLin': 'Articulated arms: travel speed',
  'rfJointLinHelp': 'Speeds up straight-line movements at once, such as the trolley and rails of gantry cranes.',
  'rfCraneCable': 'Crane: cable length',
  'rfCraneCableHelp': 'Maximum crane cable length. The hook-up zone length grows in the same proportion.',
  'rfCraneCableStrength': 'Crane: cable strength',
  'rfCraneCableStrengthHelp': 'How firmly the cable holds the load. Very high values can make the load jerk.',
  'rfCraneZone': 'Crane: hook-up zone radius',
  'rfCraneZoneHelp': 'Radius of the ground circle in which the crane looks for objects to hook.',
  'rfWinchLength': 'Winch: cable reach',
  'rfWinchLengthHelp': 'Maximum distance the winch cable reaches.',
  'rfWinchForce': 'Winch: pulling force',
  'rfWinchForceHelp': 'Force with which the winch pulls the vehicle or the hooked object.',
  'rfWinchSpeed': 'Winch: reel-in speed',
  'rfWinchSpeedHelp': 'How fast the winch reels in the cable.',
  'rfMagnetLoad': 'Magnet: maximum free load',
  'rfMagnetLoadHelp': 'Share of the truck weight the magnet lifts without tilting the crane. Heavier loads still stick but tilt the crane. If the vehicle does not define it, the game value (20 %) is used. The magnet has no attraction radius: it sticks to what it touches.',
  'rfMagnetHold': 'Magnet: holding force',
  'rfMagnetHoldHelp': 'Maximum force before the load drops off the magnet. Game value: 5.6 kN.',
 },
}

def dict_text(lang):
    return ''.join(f'{k}:`{v}`,' for k, v in T[lang].items())

def add_translations(s, name):
    en = 'sandCapacity:`Sand carrying capacity`'
    es = 'sandCapacity:`Cantidad de arena transportada`'
    s = once(s, en, dict_text('en') + en, f'{name}: diccionario inglés')
    s = once(s, es, dict_text('es') + es, f'{name}: diccionario español')
    return s

main, rend = sys.argv[1], sys.argv[2]
s = open(main, encoding='utf8').read()
if 'rfCraneSpeedXZ' in s:
    sys.exit('ERROR: el parche ya está aplicado.')

# 1) Ajustes nuevos, detrás de los de arena
s = once(s, ',{id:`frontSuspensionHeight`,path:[`properties`,`prop_truck_rb`,`suspensionSet`,`front`]',
         SPECS + ',{id:`frontSuspensionHeight`,path:[`properties`,`prop_truck_rb`,`suspensionSet`,`front`]', 'lista de ajustes')

# 2) Lectura: índice comodín [*] y valor del juego cuando falta el campo
s = once(s, 'readParameterValue(e,t){',
         'readParameterValue(e,t){t=this.rfResolve(e,t);if(t.rfDefault!==void 0){let v=this.RSSrawRead(e,t);if(v!==void 0)return v;let b=this.findNestedRange(e,t.path);return b.end>b.start?t.rfDefault:void 0}',
         'readParameterValue')

# 3) Escritura: misma resolución e inserción del campo si falta
s = once(s, 'replaceParameterValue(e,t,n,r){',
         'replaceParameterValue(e,t,n,r){t=this.rfResolve(e,t);if(t.rfDefault!==void 0&&this.RSSrawRead(e,t)===void 0)e=this.rfInsertField(e,t);',
         'replaceParameterValue')

# 4) Vinculados: no reescalar dos veces la articulación principal
s = once(s, 'replaceLinkedParameterValues(e,t,n,RSSo){for(let r of this.linkedSpecs(t)){',
         'replaceLinkedParameterValues(e,t,n,RSSo){let RSSp=t.rfWild?this.linkedKey(this.rfResolve(e,t)):void 0;for(let r of this.linkedSpecs(t)){if(RSSp&&this.linkedKey(r)===RSSp)continue;',
         'replaceLinkedParameterValues')

# 4b) Niveles +5/+10/+20 % con decimales (los originales enteros redondeaban 3 → 3/3/4)
s = once(s, 'n=o.recommendedAbsolute??o.factors.map(n=>this.roundFor(c,Math.min(t,Math.max(e,c*n))))',
         'n=o.recommendedAbsolute??o.factors.map(n=>o.rfPrec!==void 0?Number(Math.min(t,Math.max(e,c*n)).toPrecision(o.rfPrec)):this.roundFor(c,Math.min(t,Math.max(e,c*n))))',
         'niveles recomendados')

# 5) Métodos auxiliares
s = once(s, 'RSSinsertVirtual(e,t){',
         'rfResolve(e,t){if(!t.rfWild||!t.path.some(p=>p.includes(`[*]`)))return t;let q=this.findNestedRange(e,t.path.slice(0,t.path.findIndex(p=>p.includes(`[*]`))));if(q.end<=q.start)return t;for(let i=0;i<8;i++){let s={...t,path:t.path.map(p=>p.replace(`[*]`,`[${i}]`))};if(this.RSSrawRead(e,s)!==void 0)return s}return t}'
         'rfInsertField(e,t){let b=this.findNestedRange(e,t.path);if(b.end<=b.start)throw Error(`No se encontró el bloque de ${t.field}.`);let nl=e.includes(`\\r\\n`)?`\\r\\n`:`\\n`,at=e.indexOf(`\\n`,b.start)+1,fl=/\\n([ \\t]*)\\S/.exec(e.slice(b.start,b.end)),ind=fl?fl[1]:`      `,raw=Number((t.rfDefault/(t.displayScale??1)).toPrecision(12));return e.slice(0,at)+`${ind}${t.field}   =   ${raw}`+nl+e.slice(at)}'
         'RSSinsertVirtual(e,t){', 'métodos auxiliares')

# 6) Rendimiento: recordar dónde cierra cada bloque del mismo archivo (el análisis recorría el archivo entero en cada lectura)
s = once(s, 'findClosingBrace(e,t){let n=0,r=!1;',
         'findClosingBrace(e,t){if(this.rfCbT!==e){this.rfCbT=e;this.rfCbM=new Map}let k=this.rfCbM.get(t);if(k===void 0){k=this.rfCbRaw(e,t);this.rfCbM.set(t,k)}return k}rfCbRaw(e,t){let n=0,r=!1;',
         'findClosingBrace')

s = add_translations(s, 'index.cjs')
open(main, 'w', encoding='utf8').write(s)

r = open(rend, encoding='utf8').read()
r = add_translations(r, 'index-xm3nOg0u.js')
open(rend, 'w', encoding='utf8').write(r)
print('Parche 7.0.2 aplicado.')
