# Guía de uso de Roadforge

Qué se puede cambiar con Roadforge en ROADCRAFT, para qué sirve cada valor y con qué valores conviene empezar.

Guía para **Roadforge 8.0.0** · [English version](GUIDE_EN.md) · [Descargar Roadforge](https://github.com/KillNagaThul/Roadforge/releases/latest)

![Ficha de un vehículo en Roadforge](img/01_ficha_visor3d.jpg)

## Contenido

1. [Antes de empezar](#1-antes-de-empezar)
2. [Tu primer cambio, paso a paso](#2-tu-primer-cambio-paso-a-paso)
3. [Cómo leer un ajuste](#3-cómo-leer-un-ajuste)
4. [Rodillos: asfalto bien terminado](#4-rodillos-asfalto-bien-terminado)
5. [Topadoras: aplanar terreno y arena](#5-topadoras-aplanar-terreno-y-arena)
6. [Desbloquear la tracción de un eje](#6-desbloquear-la-tracción-de-un-eje) · [Tracción en el remolque](#tracción-en-el-remolque)
7. [Giro de las ruedas traseras](#7-giro-de-las-ruedas-traseras)
8. [Ruedas más grandes sin que choquen](#8-ruedas-más-grandes-sin-que-choquen)
9. [Que el vehículo no vuelque](#9-que-el-vehículo-no-vuelque)
10. [Más velocidad o más fuerza](#10-más-velocidad-o-más-fuerza)
11. [Tabla de todos los ajustes](#11-tabla-de-todos-los-ajustes)
12. [Las demás herramientas](#12-las-demás-herramientas)
13. [Si algo sale mal](#13-si-algo-sale-mal)

## 1. Antes de empezar

- **Cierra ROADCRAFT antes de guardar.** Los cambios se escriben en los archivos del juego.
- **Haz una copia de tu partida** antes de editarla o de activar «Carreteras libres».
- **Cambia pocas cosas cada vez** y pruébalas en el juego. Así sabrás qué ajuste ha hecho qué.
- **No todos los vehículos tienen todos los ajustes.** Roadforge solo enseña los que existen en cada uno. Si no ves un ajuste, ese vehículo no lo admite.
- **Las recomendaciones son puntos de partida.** Cuando un valor está probado en el juego, la guía lo dice. El resto pruébalo tú en tu vehículo.
- **Todo se puede deshacer.** Cada ajuste tiene su botón «↺ Original» y cada vehículo, «Restaurar todo el original».

## 2. Tu primer cambio, paso a paso

1. Abre la **Biblioteca** y elige un vehículo.
2. En el **Inspector de parámetros** (columna derecha), abre una sección: Motor, Suspensión, Transmisión…
3. Pulsa **Poco**, **Medio** o **Alto**, mueve el deslizador o escribe el valor.
4. Con ROADCRAFT cerrado, pulsa **Guardar cambios**. Roadforge hace antes una copia de seguridad.
5. Abre el juego y pruébalo.

Lo que guardas queda también en **Mis modificaciones**. Si una actualización del juego borra tus cambios, entra ahí y pulsa **Aplicar al juego**.

## 3. Cómo leer un ajuste

| En pantalla | Qué significa |
|---|---|
| **Original** | Valor de fábrica del vehículo. |
| **+75 L (+25 %)** | Diferencia con el valor de fábrica, en su unidad y en porcentaje. |
| **Poco / Medio / Alto** | Tres valores rápidos. Poco es el mejor punto de partida. |
| **Permitido** | Mínimo y máximo que acepta Roadforge. |
| **En la práctica** | El valor traducido a algo útil: autonomía, km/h de cada marcha… |

**Variantes.** «Aplicar también a las variantes compatibles» copia el cambio a las otras versiones del mismo vehículo (oxidada, restaurada…). Los valores mecánicos mantienen el mismo porcentaje; los anchos, ángulos y opciones copian el mismo valor.

**Modo sin límites** (Ajustes). Permite escribir valores fuera del rango. Viene desactivado. Los valores extremos pueden romper el juego o la partida, así que haz una copia antes.

## 4. Rodillos: asfalto bien terminado

Vehículos: **Arling 750R**, **Aramatsu R1** y **DS 55 Katok** (oxidado y restaurado). Los ajustes están en **Acabado del asfalto** y **Equipo de trabajo**.

Un rodillo trabaja con dos anchos distintos:

- **Ancho de aplanado**: la franja que alisa.
- **Ancho de compactado**: la franja que deja terminada.

**Regla principal: el compactado tiene que ser igual o mayor que el aplanado.** Si no, quedan bordes sin terminar. Roadforge te avisa debajo del ajuste.

![El compactado tiene que cubrir el aplanado](img/guia/rodillo_es.png)

| Ajuste | De fábrica | Poco / Medio / Alto | Permitido |
|---|---|---|---|
| Ancho de compactado | 4 m (Arling) · 4,2 m (DS 55) · 4,8 m (R1) | +10 % / +20 % / +28 % | 1 – 30 m |
| Ancho de aplanado | 3 m (4 m en el DS 55 restaurado) | ×1,5 / ×2,5 / ×4 | 0,5 – 1.000 m |
| Nivelado antes de pasar | 0,04 | 0,08 / 0,12 / 0,15 | 0,01 – 0,6 |
| Nivelado después de pasar | 0,025 | 0,05 / 0,075 / 0,1 | 0,01 – 0,4 |
| Suavizado del terreno | 0,5 m | 1 / 2 / 4 m | 0,1 – 8 m |
| Fuerza del aplanador | 500 | 2.000 / 4.000 / 8.000 | 100 – 16.000 |
| Suavizado de bordes | 0 m | 1 / 2 / 3 m | 0 – 6 m |

**Cómo configurarlo**

1. Pon **Alto** en «Ancho de compactado».
2. Escribe a mano el «Ancho de aplanado», sin pasar del compactado. Por ejemplo, 4,5 m en la Arling 750R, que queda en unos 5,1 m de compactado.
3. Pon **Medio** en los dos nivelados. Sube a **Alto** si todavía necesitas muchas pasadas.
4. Pon 1 o 2 m en «Suavizado de bordes» si quedan escalones a los lados.
5. Sube la «Fuerza del aplanador» solo si le cuesta igualar el terreno.

> **Cuidado con Medio y Alto en «Ancho de aplanado».** Multiplican por 2,5 y por 4, así que superan siempre los valores rápidos del compactado. Es mejor escribir el número.

**Consejo:** las pavimentadoras extienden de 5,25 a 6,6 m, más de lo que compacta un rodillo de fábrica. Para terminar la calzada en una pasada, iguala el compactado al ancho de tu pavimentadora.

## 5. Topadoras: aplanar terreno y arena

Vehículos: **Greenway HT500**, **Kronenwerk L34**, **Tuz 303 Karelian** y **Vostok ATM53 Pioneer**. El ancho está en **Equipo de trabajo** y el resto, en **Acabado del asfalto**.

| Ajuste | De fábrica | Recomendación para empezar |
|---|---|---|
| Ancho de la pala | De 4,85 a 6,4 m | Entre 7 y 9 m. «Poco» multiplica por 1,5. |
| Fuerza del aplanador | 35 | Déjala de fábrica. Si no puede con el terreno, prueba 100 – 200. |
| Suavizado del terreno | 0,25 m | Entre 0,5 y 1 m. Más alto redondea las formas. |
| Suavizado de bordes | 0,35 m | 1 m, para que no queden escalones entre pasadas. |

- Empieza por el **ancho de la pala**: es lo que más se nota.
- **No uses Poco / Medio / Alto en «Fuerza del aplanador» de una topadora.** Esos valores (2.000 a 8.000) están pensados para rodillos, que salen de fábrica con 500. La topadora sale con 35.
- Una pala muy ancha también mueve el terreno que no quieres tocar. Para trabajos junto a edificios o carreteras terminadas, vuelve a un ancho pequeño.
- El ancho cambia la zona de trabajo, no el tamaño de la pala que ves.

**Orden de trabajo de una carretera:** arena con el volquete, nivelar con la topadora, asfalto con la pavimentadora y terminar con el rodillo. Funciona mejor si los anchos de las cuatro máquinas son parecidos.

## 6. Desbloquear la tracción de un eje

Los ajustes están en la sección **Tracción**. Hay dos que trabajan juntos:

- **Tracción total**: siempre activa, controlada por el conductor (la pones y quitas en el juego) o siempre desactivada.
- **Tracción · eje N**: qué hace el motor con las ruedas de ese eje. Es un ajuste experimental.

| Opción de «Tracción · eje N» | Resultado |
|---|---|
| **Siempre con tracción** | El motor mueve ese eje en todo momento. |
| **Solo con la tracción total** | Solo lo mueve cuando la tracción total está puesta. |
| **Sin tracción** | No lo mueve nunca. |

![Qué ruedas mueve cada opción](img/guia/traccion_ejes_es.png)

**Cómo desbloquearla**

1. Abre el vehículo y entra en **Tracción**.
2. Mira qué pone en cada eje. El eje 1 es el delantero.
3. En el eje que quieras activar, elige **Siempre con tracción**.
4. Guarda y pruébalo en barro o en una cuesta.

> Si un vehículo tiene la tracción total «Siempre desactivada», la opción «Solo con la tracción total» no hace nada. Usa «Siempre con tracción», o cambia la tracción total a «Controlado por el conductor».

**Camiones en los que más se nota**

| Vehículo | Cómo viene de fábrica | Qué cambiar |
|---|---|---|
| Baikal 5916 (grúa) | **Eje trasero sin tracción** | Eje trasero: Siempre con tracción |
| Azov 4317DL | Eje delantero sin tracción | Eje delantero: Siempre con tracción |
| ALCES C400 hormigonera | Tracción total desactivada | Los dos ejes delanteros: Siempre con tracción |
| Wayfarer ST7050 (con y sin semirremolque) | Tracción total desactivada | Eje delantero: Siempre con tracción |
| Wayfarer con cisterna de gas | Tracción total desactivada | Eje delantero: Siempre con tracción |

En casi todos los demás camiones, las ruedas traseras de la cabeza tractora ya tienen tracción de fábrica y lo que falta suele ser la delantera. **Los remolques son otra cosa: sus ruedas vienen siempre sin tracción.**

- **Bloqueo diferencial**: hace que las ruedas de cada eje giren a la vez. Ayuda a salir del barro, pero el vehículo gira peor. «Controlado por el conductor» es la opción más cómoda.
- **Marcha baja disponible**: permite usar la marcha baja (L) en el juego.
- La tracción total gasta más combustible.
- Los vehículos de orugas no tienen tracción por eje.

### Tracción en el remolque

De fábrica, las ruedas de los remolques no empujan: el camión arrastra todo el peso. Con Roadforge puedes hacer que el motor mueva también los ejes de la plataforma de carga. Es lo que más interesa en transportes pesados que se atascan en barro o en cuestas.

| Vehículo | Ejes del remolque que se pueden activar |
|---|---|
| **Derry Longhorn HH Heavy Hauler** | Ejes 5 y 6 |
| ZIKZ 605E Mobile Scalper (oxidado y restaurado) | Ejes 5, 6 y 7 |
| Wayfarer ST7050 con semirremolque (carga, frigorífico, combustible y lona) | Ejes 4, 5 y 6 |
| Wayfarer con cisterna de gas | Ejes 4, 5 y 6 |
| Tuz 119 Lynx Scout con remolque | Ejes 4, 5 y 6 |

**Ejemplo: Derry Longhorn HH Heavy Hauler**

1. Abre el vehículo y entra en **Tracción**.
2. Baja hasta **Tracción · eje 5 (remolque 1)** y **Tracción · eje 6 (remolque 2)**. De fábrica ponen «Sin tracción».
3. Elige **Siempre con tracción** en los dos. Con esos dos ajustes se cambian las ocho ruedas de la plataforma, también las de los ejes 7 y 8.
4. Guarda y pruébalo primero sin carga y en terreno llano. Después, con carga.

- Activa **todos** los ejes del remolque, no solo uno.
- Si al remolque le falta agarre, ponle neumáticos con mejor agarre en **Ruedas y neumáticos**.
- Si el remolque empuja al camión en las curvas, deja la tracción solo en los últimos ejes o vuelve a «Sin tracción».
- Los ejes del remolque también pueden girar: ver [sección 7](#7-giro-de-las-ruedas-traseras).
- El **ZIKZ 605E Heavy Transporter** todavía no ofrece la tracción por eje en Roadforge 8.0.0.

## 7. Giro de las ruedas traseras

El ajuste es **Dirección → Ángulo de giro · eje N**, en grados, de −45 a 45. Es experimental. Roadforge lo ofrece también en ejes que de fábrica no giran.

![Efecto del ángulo de giro del eje trasero](img/guia/giro_ejes_es.png)

- **Negativo**: las ruedas traseras giran al contrario que las delanteras. El vehículo da la vuelta en menos espacio. Es lo que buscas casi siempre.
- **Positivo**: giran hacia el mismo lado que las delanteras y el vehículo se desplaza en diagonal.
- **0**: el eje no gira.

**Cómo activarlo**

1. Abre el vehículo y entra en **Dirección**.
2. Busca el último eje del camión. Los ejes van numerados de delante hacia atrás y llevan su nombre: delantero, central, trasero, remolque.
3. Escribe **−10**. Está probado en el juego con el Wayfarer OFT96 grúa.
4. Guarda y prueba a poca velocidad. Si quieres girar más cerrado, baja de 5 en 5 grados.

**Valores que usa el propio juego**

| Vehículo | Delante | Detrás |
|---|---|---|
| Derry Longhorn 4520 y HH | 23° | −15° en el último eje |
| Menzi A91 | 15° | −15° |
| EPEC HWC945 (4 ejes) | 30° y 20° | 0° en el tercero, −20° en el cuarto |

- **Con dos ejes traseros**, haz como la EPEC: gira más el último y menos (o nada) el anterior. Por ejemplo, −5 y −10.
- **No pases de −20** sin probar. Al girar, la parte trasera se abre hacia fuera y es más fácil golpear algo o volcar con carga.
- **Con ruedas grandes**, mira que no rocen la carrocería al girar. Si rozan, usa «Separación de ruedas».
- En la Derry Longhorn HH, los ejes 7 y 8 del remolque no aparecen por separado: giran junto con los ejes 5 y 6.
- En la Kronenwerk L34 zanjadora, las ruedas de un mismo eje salen por separado. Pon el mismo valor en las dos.
- **No está disponible** en vehículos de orugas ni en los que no giran con un ángulo de rueda, como el Baikal 65206 o el Greenway 740.

**Vehículos compatibles:** ALCES C400, Armiger Thunder, Azov 4317DL, Derry Longhorn, Don 71 y 72 Malamute, EPEC HWC945, Hollander Mk11, Invictus Type A, Isonzo M1, Kronenwerk L34 zanjadora, Menzi A91, Minuteman K350 y K370, Mtk 2006, Mule T1, Nota Allegro, Scout PZ14, Step Pike y Pike Jollier, Tayga 6455B, Voltrack Concrete MX, Voron 3327, Wayfarer OFT96 y ST7050, y ZIKZ 605E y 612C.

## 8. Ruedas más grandes sin que choquen

Abre el vehículo y pulsa **Ruedas y neumáticos**.

![Ventana Ruedas y neumáticos](img/03_ruedas.jpg)

1. Pulsa **Elegir neumático** y escoge el de otro vehículo. «Más anchos primero» los ordena por ancho visible.
2. Ajusta el **Radio** poco a poco (de 0,01 en 0,01) y mira el resultado en el visor 3D.
3. Pulsa **Guardar ruedas**.
4. Si rozan la carrocería, sube **Suspensión → Separación de ruedas · eje N** a 0,1 o 0,2 m.
5. Mira las flechas de **nivelación** del visor: verdes, nivelado; rojas, no. Corrige con la altura de suspensión delantera o trasera.

| Ajuste de rueda | Qué hace | Permitido |
|---|---|---|
| **Radio** | Tamaño de la rueda. | 0,08 – 2,5 m |
| **Ancho de agarre** | La huella que agarra. No ensancha el neumático que se ve. | 0,05 – 10 m |
| **Masa** | Peso de la rueda. Mucha masa cambia cómo conduce. | 10 – 20.000 kg |
| **Agarre lateral** | Resistencia a derrapar de lado. | 0 – 5 |
| **Fricción por terreno** | Agarre en cada superficie. Más alto agarra más. | 0 – 30 |
| **Deformación** | Cuánto se hunde el neumático en suelo blando. | 0 – 30 |
| **Rueda doble** | Pone o quita la segunda rueda, donde se admite. | Sí / No |

- Con ruedas más grandes, el juego ya sube el vehículo. No hace falta subir también la suspensión.
- Para ver ruedas más anchas, elige un neumático más ancho. El «Ancho de agarre» no cambia el aspecto.
- «Restaurar ruedas originales» devuelve solo las ruedas. «Restaurar todo el original» no las toca.

## 9. Que el vehículo no vuelque

Todo está en **Suspensión**. Prueba en este orden:

1. **Centro de gravedad · altura**: escribe −0,3 y baja hasta −0,6 si hace falta. Es lo que más ayuda.
2. **Separación de ruedas**: 0,1 – 0,2 m en todos los ejes. Más ancho, más estable. Probado en el juego con +0,2 m en el Wayfarer OFT96 grúa.
3. **Dureza de la suspensión**: «Poco» o «Medio» si se inclina mucho con carga.
4. **Amortiguación**: «Medio» si rebota después de los baches.

Deja el centro de gravedad **lateral** en 0, salvo que el vehículo se incline hacia un lado. **Adelante/atrás** sirve para repartir el peso: positivo lo lleva hacia delante.

## 10. Más velocidad o más fuerza

- **La velocidad la dan las marchas**, no la fuerza del motor.
- **La fuerza del motor** sirve para subir cuestas y arrastrar carga.

**Para ir más rápido:** en **Transmisión**, pulsa el mismo nivel (por ejemplo, Medio) en todas las marchas. Cada marcha tiene que ser más rápida que la anterior. Una marcha más rápida empuja menos, así que sube también la fuerza del motor un nivel.

**Para subir mejor las cuestas:** sube la fuerza del motor y baja la «Espera antes de bajar de marcha».

**Marcha alta (H) y baja (L):** son marchas fijas que eliges en el juego. No forman parte del cambio automático.

**Enlazar marchas** viene activado: al cambiar la velocidad mínima de una marcha, la máxima de la anterior toma el mismo valor.

## 11. Tabla de todos los ajustes

Los porcentajes se calculan sobre el valor de fábrica de cada vehículo.

### Motor

| Ajuste | Qué hace | Permitido | Poco / Medio / Alto |
|---|---|---|---|
| Fuerza del motor | Empuje para cuestas y carga. No sube la velocidad punta. | 70 – 135 % | +8 / +18 / +30 % |
| Respuesta del motor | Lo rápido que sube de vueltas. Muy alta puede dar tirones. | 80 – 120 % | +4 / +9 / +15 % |
| Retardo del freno | Segundos hasta frenar del todo. Menos es mejor. | 70 – 125 % | −8 / −16 / −25 % |

### Combustible

| Ajuste | Qué hace | Permitido | Poco / Medio / Alto |
|---|---|---|---|
| Capacidad del tanque | Litros del depósito. | 75 – 150 % | +10 / +25 / +50 % |
| Consumo de combustible | Litros por segundo mientras aceleras. Al ralentí gasta la mitad. | 70 – 130 % | −10 / −20 / −30 % |
| Depósito de reserva | Litros de la reserva, en los vehículos que la tienen. | 50 – 300 % | +25 / +50 / +100 % |
| Reserva infinita | La reserva no se gasta nunca. | Sí / No | – |

Para que un vehículo no gaste nada, activa el modo sin límites y pon el consumo a 0.

### Suspensión

| Ajuste | Qué hace | Permitido | Poco / Medio / Alto |
|---|---|---|---|
| Altura de suspensión | Sube o baja la carrocería. Hay valores por eje y para el remolque. | 0 – 1,5 m | +10 / +25 / +50 % |
| Dureza de la suspensión | Más dura se hunde menos con carga, pero rebota más. | 40 – 300 % | +6 / +14 / +22 % |
| Amortiguación | Frena el rebote. Demasiada deja el vehículo rígido. | 30 – 800 % | +4 / +9 / +15 % |
| Centro de gravedad · altura | Negativo es más bajo: vuelca menos. | −1,5 – 1 m | −0,3 / −0,6 / −0,9 m |
| Centro de gravedad · adelante/atrás | Positivo lleva el peso hacia delante. | −2 – 2 m | 0,2 / 0,4 / 0,6 m |
| Centro de gravedad · lateral | Mueve el peso a un lado. | −1 – 1 m | – |
| Separación de ruedas · eje N | Positivo separa las ruedas hacia fuera, igual por los dos lados. | −0,3 – 0,5 m | 0,1 / 0,2 / 0,3 m |

### Transmisión

| Ajuste | Qué hace | Permitido | Poco / Medio / Alto |
|---|---|---|---|
| Marcha N · giro de las ruedas | Velocidad de cada marcha. La última marca la velocidad punta. | 70 – 160 % | +10 / +20 / +35 % |
| Marcha N · velocidad mínima y máxima | Los km/h a los que el cambio automático cambia de marcha. | 0 – 200 km/h | – |
| Marcha alta, marcha baja y marcha atrás | Velocidad de estas marchas. | 85 – 112 % | +3 / +6 / +10 % |
| Espera antes de cambiar de marcha | Segundos de espera. Menos cambia antes. | 70 – 130 % | −10 / −20 / −30 % |
| Espera al subir, al bajar y en punto muerto | Lo mismo para cada caso. | 75 – 125 % | −6 / −12 / −20 % |
| Tiempo de embrague | Segundos sin empuje en cada cambio. | 75 – 125 % | −6 / −12 / −20 % |

### Dirección

| Ajuste | Qué hace | Permitido | Poco / Medio / Alto |
|---|---|---|---|
| Velocidad de giro del volante | Lo rápido que giran las ruedas. Muy alta es nerviosa a velocidad. | 80 – 120 % | +4 / +8 / +12 % |
| Vuelta al centro de la dirección | Lo rápido que se endereza sola. | 80 – 120 % | +4 / +8 / +12 % |
| Ángulo de giro · eje N | Grados que gira cada eje. Ver [sección 7](#7-giro-de-las-ruedas-traseras). | −45 – 45° | – |

### Tracción

| Ajuste | Qué hace | Opciones |
|---|---|---|
| Tracción total | Todos los ejes empujan. | Siempre activo / Controlado por el conductor / Siempre desactivado |
| Bloqueo diferencial | Las ruedas de cada eje giran a la vez. | Siempre activo / Controlado por el conductor / Siempre desactivado |
| Marcha baja disponible | Permite usar la marcha baja (L). | Sí / No |
| Tracción · eje N | Qué hace el motor con ese eje, también en los remolques. Ver [sección 6](#6-desbloquear-la-tracción-de-un-eje). | Siempre / Solo con la tracción total / Sin tracción |

### Equipo de trabajo: obra y arena

| Ajuste | Qué hace | Permitido | Poco / Medio / Alto |
|---|---|---|---|
| Ancho de trabajo de la pavimentadora | Franja de asfalto que extiende. De fábrica, 5,25 o 6,6 m. | 0,5 – 1.000 m | ×1,5 / ×2,5 / ×4 |
| Ancho de trabajo del volquete | Franja de arena que deja al descargar en marcha. De fábrica, 1,3 m. | 0,5 – 1.000 m | ×1,5 / ×2,5 / ×4 |
| Cantidad de arena transportada | Toneladas con la caja llena. Más arena, más peso. | 75 – 125 % | +5 / +10 / +20 % |
| Distancia de funcionamiento de arena | Alcance del suministro de arena, no el ancho de vertido. | 20 – 10.000 m | +25 / +50 / +100 % |
| Proporción de arena válida (ZIKZ 605E) | Arena que debe haber en el suelo para trabajar. 0 quita el requisito. | 0 – 1 | 0,2 / 0,1 / 0 |
| Radio de detección de arena (ZIKZ 605E) | Zona donde busca esa arena. De fábrica, 6 m. | 1 – 20 m | 8 / 12 / 20 m |

### Equipo de trabajo: grúas, winch e imán

| Ajuste | Qué hace | Permitido |
|---|---|---|
| Grúa: velocidad de giro y alcance | Lo rápido que gira y mueve el brazo. | 50 – 300 % |
| Grúa: velocidad vertical | Lo rápido que sube, baja y se despliega. | 50 – 300 % |
| Grúa: límite de las articulaciones | Tope de giro del brazo. Súbelo si las velocidades no se notan. | 50 – 300 % |
| Grúa: velocidad del brazo telescópico | Lo rápido que se alarga y se recoge. | 50 – 300 % |
| Grúa: longitud del cable | Metros de cable y zona de enganche. | 50 – 400 % |
| Grúa: fuerza del cable | Firmeza con la que sujeta la carga. Muy alta puede dar tirones. | 50 – 400 % |
| Grúa: radio de la zona de enganche | Zona del suelo donde busca carga. | 50 – 300 % |
| Brazos articulados: velocidad | Acelera a la vez todas las articulaciones con motor. | 50 – 300 % |
| Winch: alcance, fuerza y velocidad | Metros de cable, tiro y rapidez al recoger. | 50 – 400 % |
| Imán: carga libre máxima (EPEC MAG240) | Peso que levanta sin inclinar la grúa. De fábrica, el 20 % del peso del camión. | 50 – 500 % |
| Imán: fuerza de sujeción (EPEC MAG240) | Fuerza antes de que se suelte la carga. De fábrica, 5,6 kN. | 50 – 500 % |

En todos ellos, Poco / Medio / Alto son +5 / +10 / +20 %. Sube poco a poco: un brazo demasiado rápido cuesta más de controlar.

### Agua (experimental)

| Ajuste | Qué hace | Permitido |
|---|---|---|
| Altura del punto de inundación | Más alto aguanta agua más profunda. | −1 – 5 m |
| Nivel del aviso de agua | Cuándo salta el aviso (0,75 = al 75 % de esa altura). | 0,1 – 1 |
| Tiempo hasta inundarse | Segundos bajo el agua antes de inundarse. | 0,5 – 30 s |
| Altura del aviso de agua en cabina | Más alto, el aviso salta más tarde. | −3 – 3 m |

## 12. Las demás herramientas

### Mis modificaciones

Guarda todos tus cambios como una receta.

- **Comprobar**: compara la receta con el juego.
- **Aplicar al juego**: vuelve a poner tus cambios, por ejemplo tras una actualización.
- **Volver a la copia anterior** y **Restaurar el original**: deshacen los cambios.
- **Importar receta / Exportar**: sirven para guardar tu configuración o compartirla.
- **Tienda · cisterna de combustible**: capacidad (1.500 L de fábrica), cisterna infinita y precios de compra y venta.

### Mods

Suelta el `.zip` de Nexus tal cual. Roadforge hace una copia, avisa si choca con otro mod y vuelve a aplicar tus cambios encima.

### Partidas

- Dinero, experiencia, nombre de la empresa, camiones y mapas desbloqueados.
- Recursos de la base y fichas de servicio de cada mapa.
- **Dificultad**: combustible, convoyes, economía, puentes, evacuación, canteras, precios y consumo de hormigón. Cambiarla a mitad de partida es experimental.
- Quitar niebla y marcar edificios como descubiertos (experimental).
- Los mapas de DLC solo se desbloquean si los marcas a mano.
- Se hace una copia de la partida antes de guardar.

### Arena infinita (F9)

1. Actívala en Roadforge o pulsa **F9** dentro del juego.
2. Deja Roadforge abierto; puede estar minimizado o en la bandeja.
3. Carga un poco de arena, levanta la caja y déjala levantada para descargar sin parar.

El nivel **Lleno** es el recomendado. **Arena sin peso** deja la carga en el 5 % de su peso y ayuda a los volquetes de orugas a girar.

### Carreteras libres

Permite echar arena, nivelar, asfaltar y compactar en zonas protegidas del mapa. Úsalo en solitario y con copia de la partida. No entierres garajes, zonas de carga ni rutas de convoyes. **Desactivarlo no quita la arena ni el asfalto que ya hayas puesto.**

### Velocímetro (F10)

Velocímetro y cuentarrevoluciones encima del juego, en 8 estilos. **F11** permite moverlos, cambiar el tamaño con la rueda del ratón y el estilo con las flechas. El juego tiene que estar en **«Ventana sin bordes»**.

## 13. Si algo sale mal

| Problema | Solución |
|---|---|
| No me deja guardar | Cierra ROADCRAFT. Si avisa del rango, vuelve a un valor permitido. |
| El cambio no se nota en el juego | Comprueba que pulsaste «Guardar cambios» y que usas esa misma versión del vehículo (oxidada, restaurada, nueva). |
| El vehículo se comporta raro | Pulsa «↺ Original» en el último ajuste que cambiaste. |
| Quiero empezar de cero con un vehículo | «Restaurar todo el original». Para las ruedas, «Restaurar ruedas originales». |
| El juego se actualizó y perdí los cambios | Mis modificaciones → Comprobar → Aplicar al juego. |
| El juego no arranca o falla | Mis modificaciones → Restaurar el original. Si sigue igual, verifica los archivos del juego en Steam. |
| No aparece un ajuste | Ese vehículo no lo tiene en los archivos del juego. |

Más detalles en la [guía de restauración](RESTAURACION.md). Si encuentras un fallo, abre un [issue en GitHub](https://github.com/KillNagaThul/Roadforge/issues) con el vehículo, el ajuste, el valor y lo que ha pasado.

---

Los valores de fábrica y los límites salen de Roadforge 8.0.0. Una actualización de ROADCRAFT puede cambiarlos. Roadforge es una herramienta no oficial.
