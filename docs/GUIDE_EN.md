# Roadforge user guide

What you can change in ROADCRAFT with Roadforge, what each value does and which values to start with.

Guide for **Roadforge 8.0.0** · [Versión en español](GUIA_ES.md) · [Download Roadforge](https://github.com/KillNagaThul/Roadforge/releases/latest)

![A vehicle sheet in Roadforge](img/en/01_vehicle_sheet_3d_viewer.jpg)

## Contents

1. [Before you start](#1-before-you-start)
2. [Your first change, step by step](#2-your-first-change-step-by-step)
3. [How to read a setting](#3-how-to-read-a-setting)
4. [Rollers: properly finished asphalt](#4-rollers-properly-finished-asphalt)
5. [Dozers: flattening terrain and sand](#5-dozers-flattening-terrain-and-sand)
6. [Unlock drive on an axle](#6-unlock-drive-on-an-axle) · [Trailer drive](#trailer-drive)
7. [Rear-wheel steering](#7-rear-wheel-steering)
8. [Bigger wheels that do not hit the body](#8-bigger-wheels-that-do-not-hit-the-body)
9. [Stop a vehicle from rolling over](#9-stop-a-vehicle-from-rolling-over)
10. [More speed or more pull](#10-more-speed-or-more-pull)
11. [Table of every setting](#11-table-of-every-setting)
12. [The other tools](#12-the-other-tools)
13. [If something goes wrong](#13-if-something-goes-wrong)

## 1. Before you start

- **Close ROADCRAFT before saving.** Changes are written to the game files.
- **Back up your save** before editing it or turning on "Free roads".
- **Change a few things at a time** and test them in game. That way you know which setting did what.
- **Not every vehicle has every setting.** Roadforge only shows the ones that exist on each vehicle. If you cannot see a setting, that vehicle does not support it.
- **The recommendations are starting points.** When a value has been tested in game, the guide says so. Test the rest on your own vehicle.
- **Everything can be undone.** Each setting has an "↺ Original" button and each vehicle has "Restore all original".

## 2. Your first change, step by step

1. Open the **Library** and pick a vehicle.
2. In the **Parameter inspector** (right column), open a section: Engine, Suspension, Gearbox…
3. Press **Low**, **Medium** or **High**, move the slider or type the value.
4. With ROADCRAFT closed, press **Save changes**. Roadforge makes a backup first.
5. Start the game and test it.

Everything you save is also kept in **My modifications**. If a game update wipes your changes, go there and press **Apply to game**.

## 3. How to read a setting

| On screen | What it means |
|---|---|
| **Original** | The vehicle's factory value. |
| **+75 L (+25 %)** | Difference from the factory value, in its unit and as a percentage. |
| **Low / Medium / High** | Three quick values. Low is the best place to start. |
| **Allowed** | Lowest and highest value Roadforge accepts. |
| **In practice** | The value turned into something useful: range, km/h per gear… |

**Variants.** "Also apply to compatible variants" copies the change to the other versions of the same vehicle (rusty, restored…). Mechanical values keep the same percentage; widths, angles and options copy the same value.

**No-limits mode** (Settings). Lets you type values outside the range. It is off by default. Extreme values can break the game or your save, so back up first.

## 4. Rollers: properly finished asphalt

Vehicles: **Arling 750R**, **Aramatsu R1** and **DS 55 Katok** (rusty and restored). The settings are in **Asphalt finish** and **Work equipment**.

A roller works with two different widths:

- **Flattening width**: the strip it smooths.
- **Compaction width**: the strip it leaves finished.

**Main rule: compaction must be equal to or wider than flattening.** Otherwise the edges stay unfinished. Roadforge warns you under the setting.

![Compaction must cover what the roller flattens](img/guia/rodillo_en.png)

| Setting | Factory | Low / Medium / High | Allowed |
|---|---|---|---|
| Compaction width | 4 m (Arling) · 4.2 m (DS 55) · 4.8 m (R1) | +10 % / +20 % / +28 % | 1 – 30 m |
| Flattening width | 3 m (4 m on the restored DS 55) | ×1.5 / ×2.5 / ×4 | 0.5 – 1,000 m |
| Levelling before pass | 0.04 | 0.08 / 0.12 / 0.15 | 0.01 – 0.6 |
| Levelling after pass | 0.025 | 0.05 / 0.075 / 0.1 | 0.01 – 0.4 |
| Terrain smoothing | 0.5 m | 1 / 2 / 4 m | 0.1 – 8 m |
| Flattener power | 500 | 2,000 / 4,000 / 8,000 | 100 – 16,000 |
| Edge blending | 0 m | 1 / 2 / 3 m | 0 – 6 m |

**How to set it up**

1. Set "Compaction width" to **High**.
2. Type the "Flattening width" by hand, no wider than the compaction. For example, 4.5 m on the Arling 750R, which ends up with about 5.1 m of compaction.
3. Set both levelling values to **Medium**. Go to **High** if you still need many passes.
4. Set "Edge blending" to 1 or 2 m if you get steps at the sides.
5. Raise "Flattener power" only if it struggles to even out the ground.

> **Careful with Medium and High on "Flattening width".** They multiply it by 2.5 and 4, so they always go past the quick compaction values. It is better to type the number.

**Tip:** pavers lay 5.25 to 6.6 m, more than a factory roller compacts. To finish the road in one pass, match the compaction width to your paver.

## 5. Dozers: flattening terrain and sand

Vehicles: **Greenway HT500**, **Kronenwerk L34**, **Tuz 303 Karelian** and **Vostok ATM53 Pioneer**. The width is in **Work equipment** and the rest in **Asphalt finish**.

| Setting | Factory | Where to start |
|---|---|---|
| Blade width | 4.85 to 6.4 m | 7 to 9 m. "Low" multiplies it by 1.5. |
| Flattener power | 35 | Leave it at factory. If it cannot move the ground, try 100 – 200. |
| Terrain smoothing | 0.25 m | 0.5 to 1 m. Higher rounds off shapes. |
| Edge blending | 0.35 m | 1 m, so no steps are left between passes. |

- Start with the **blade width**: it makes the biggest difference.
- **Do not use Low / Medium / High for "Flattener power" on a dozer.** Those values (2,000 to 8,000) are meant for rollers, which have 500 from the factory. A dozer has 35.
- A very wide blade also moves ground you do not want to touch. For work next to buildings or finished roads, go back to a narrow width.
- The width changes the working area, not the size of the blade you see.

**Road-building order:** sand with the dump truck, level it with the dozer, lay asphalt with the paver and finish with the roller. It works best when the four machines have similar widths.

## 6. Unlock drive on an axle

The settings are in the **Drivetrain** section. Two of them work together:

- **All-wheel drive**: always on, driver controlled (you switch it in game) or always off.
- **Drive · axle N**: what the engine does with that axle's wheels. This setting is experimental.

| "Drive · axle N" option | Result |
|---|---|
| **Always driven** | The engine drives that axle all the time. |
| **Only with all-wheel drive** | It is driven only while all-wheel drive is on. |
| **Not driven** | It is never driven. |

![Which wheels each option drives](img/guia/traccion_ejes_en.png)

**How to unlock it**

1. Open the vehicle and go to **Drivetrain**.
2. Check what each axle says. Axle 1 is the front one.
3. On the axle you want to drive, choose **Always driven**.
4. Save, then test it in mud or on a hill.

> If a vehicle has all-wheel drive set to "Always off", the option "Only with all-wheel drive" does nothing. Use "Always driven", or change all-wheel drive to "Driver controlled".

**Trucks where it matters most**

| Vehicle | From the factory | What to change |
|---|---|---|
| Baikal 5916 (crane) | **Rear axle not driven** | Rear axle: Always driven |
| Azov 4317DL | Front axle not driven | Front axle: Always driven |
| ALCES C400 concrete mixer | All-wheel drive off | Both front axles: Always driven |
| Wayfarer ST7050 (with or without semitrailer) | All-wheel drive off | Front axle: Always driven |
| Wayfarer gas semitrailer | All-wheel drive off | Front axle: Always driven |

On almost every other truck, the tractor's rear wheels are already driven from the factory and the missing one is usually the front axle. **Trailers are different: their wheels always come without drive.**

- **Differential lock**: makes the wheels on each axle turn together. It helps you get out of mud, but the vehicle turns worse. "Driver controlled" is the most convenient option.
- **Low range available**: lets you use low gear (L) in game.
- All-wheel drive uses more fuel.
- Tracked vehicles have no drive per axle.

### Trailer drive

From the factory, trailer wheels do not push: the truck drags all the weight. With Roadforge, the engine can drive the axles of the cargo platform too. This matters most on heavy haulers that get stuck in mud or on hills.

| Vehicle | Trailer axles you can drive |
|---|---|
| **Derry Longhorn HH Heavy Hauler** | Axles 5 and 6 |
| ZIKZ 605E Mobile Scalper (rusty and restored) | Axles 5, 6 and 7 |
| Wayfarer ST7050 with semitrailer (cargo, fridge, fuel and tent) | Axles 4, 5 and 6 |
| Wayfarer gas semitrailer | Axles 4, 5 and 6 |
| Tuz 119 Lynx Scout with trailer | Axles 4, 5 and 6 |

**Example: Derry Longhorn HH Heavy Hauler**

1. Open the vehicle and go to **Drivetrain**.
2. Scroll down to **Drive · axle 5 (trailer 1)** and **Drive · axle 6 (trailer 2)**. From the factory they say "Not driven".
3. Choose **Always driven** on both. Those two settings change all eight platform wheels, including the ones on axles 7 and 8.
4. Save, then test it first unloaded and on flat ground. After that, with a load.

- Turn on **every** trailer axle, not just one.
- If the trailer lacks grip, give it tires with better grip in **Wheels and tires**.
- If the trailer pushes the truck in turns, keep drive on the last axles only or go back to "Not driven".
- Trailer axles can steer too: see [section 7](#7-rear-wheel-steering).
- The **ZIKZ 605E Heavy Transporter** does not offer drive per axle in Roadforge 8.0.0 yet.

## 7. Rear-wheel steering

The setting is **Steering → Steering angle · axle N**, in degrees, from −45 to 45. It is experimental. Roadforge also offers it on axles that do not steer from the factory.

![What the rear axle steering angle does](img/guia/giro_ejes_en.png)

- **Negative**: the rear wheels turn the opposite way to the front ones. The vehicle turns in less space. This is what you want most of the time.
- **Positive**: they turn the same way as the front ones and the vehicle moves diagonally.
- **0**: the axle does not steer.

**How to turn it on**

1. Open the vehicle and go to **Steering**.
2. Find the truck's last axle. Axles are numbered front to back and show their name: front, middle, rear, trailer.
3. Type **−10**. This was tested in game on the Wayfarer OFT96 crane.
4. Save and test at low speed. If you want tighter turns, go down 5 degrees at a time.

**Values the game itself uses**

| Vehicle | Front | Rear |
|---|---|---|
| Derry Longhorn 4520 and HH | 23° | −15° on the last axle |
| Menzi A91 | 15° | −15° |
| EPEC HWC945 (4 axles) | 30° and 20° | 0° on the third, −20° on the fourth |

- **With two rear axles**, do what the EPEC does: steer the last one more and the one before it less (or not at all). For example, −5 and −10.
- **Do not go past −20** without testing. The rear end swings outwards in turns, so it is easier to hit something or tip over with a load.
- **With big wheels**, check that they do not rub the body when steering. If they do, use "Wheel track".
- On the Derry Longhorn HH, trailer axles 7 and 8 are not listed separately: they steer together with axles 5 and 6.
- On the Kronenwerk L34 trench digger, the wheels of one axle are listed separately. Use the same value on both.
- **Not available** on tracked vehicles or on vehicles that do not steer with a wheel angle, such as the Baikal 65206 or the Greenway 740.

**Supported vehicles:** ALCES C400, Armiger Thunder, Azov 4317DL, Derry Longhorn, Don 71 and 72 Malamute, EPEC HWC945, Hollander Mk11, Invictus Type A, Isonzo M1, Kronenwerk L34 trench digger, Menzi A91, Minuteman K350 and K370, Mtk 2006, Mule T1, Nota Allegro, Scout PZ14, Step Pike and Pike Jollier, Tayga 6455B, Voltrack Concrete MX, Voron 3327, Wayfarer OFT96 and ST7050, and ZIKZ 605E and 612C.

## 8. Bigger wheels that do not hit the body

Open the vehicle and press **Wheels and tires**.

![Wheels and tires window](img/en/03_wheels_and_tires.jpg)

1. Press **Choose tire** and pick one from another vehicle. "Widest first" sorts them by visible width.
2. Change the **Radius** little by little (0.01 at a time) and check the result in the 3D viewer.
3. Press **Save wheels**.
4. If they hit the body, raise **Suspension → Wheel track · axle N** to 0.1 or 0.2 m.
5. Check the **level** arrows in the viewer: green is level, red is not. Correct it with the front or rear suspension height.

| Wheel setting | What it does | Allowed |
|---|---|---|
| **Radius** | Wheel size. | 0.08 – 2.5 m |
| **Grip width** | The footprint that grips. It does not widen the visible tire. | 0.05 – 10 m |
| **Mass** | Wheel weight. A lot of mass changes how the vehicle drives. | 10 – 20,000 kg |
| **Sideways friction** | Resistance to sliding sideways. | 0 – 5 |
| **Friction per terrain** | Grip on each surface. Higher grips more. | 0 – 30 |
| **Deformation** | How much the tire digs into soft ground. | 0 – 30 |
| **Double tire** | Adds or removes the second wheel, where supported. | Yes / No |

- With bigger wheels the game already raises the vehicle. You do not need to raise the suspension too.
- For wheels that look wider, pick a wider tire. "Grip width" does not change the look.
- "Restore original wheels" only restores the wheels. "Restore all original" leaves them alone.

## 9. Stop a vehicle from rolling over

Everything is in **Suspension**. Try it in this order:

1. **Center of mass · height**: type −0.3 and go down to −0.6 if needed. This helps the most.
2. **Wheel track**: 0.1 – 0.2 m on every axle. Wider is more stable. Tested in game with +0.2 m on the Wayfarer OFT96 crane.
3. **Suspension stiffness**: "Low" or "Medium" if it leans a lot under load.
4. **Damping**: "Medium" if it keeps bouncing after bumps.

Leave the **sideways** center of mass at 0 unless the vehicle leans to one side. **Front/back** shifts the weight: positive moves it forward.

## 10. More speed or more pull

- **Speed comes from the gears**, not from engine torque.
- **Engine torque** helps you climb and pull loads.

**To go faster:** in **Gearbox**, press the same level (for example, Medium) on every gear. Each gear must be faster than the previous one. A faster gear pushes less, so raise engine torque one level too.

**To climb better:** raise engine torque and lower "Wait before downshifting".

**High gear (H) and low gear (L):** these are fixed gears you pick in game. They are not part of the automatic gearbox.

**Link gears** is on by default: when you change a gear's minimum speed, the previous gear's maximum takes the same value.

## 11. Table of every setting

Percentages are based on each vehicle's factory value.

### Engine

| Setting | What it does | Allowed | Low / Medium / High |
|---|---|---|---|
| Engine torque | Push for hills and loads. It does not raise top speed. | 70 – 135 % | +8 / +18 / +30 % |
| Engine responsiveness | How fast it revs up. Too high can feel jerky. | 80 – 120 % | +4 / +9 / +15 % |
| Brake delay | Seconds until the brakes bite fully. Lower is better. | 70 – 125 % | −8 / −16 / −25 % |

### Fuel

| Setting | What it does | Allowed | Low / Medium / High |
|---|---|---|---|
| Fuel tank capacity | Liters in the tank. | 75 – 150 % | +10 / +25 / +50 % |
| Fuel consumption | Liters per second while accelerating. Idling uses half. | 70 – 130 % | −10 / −20 / −30 % |
| Reserve tank | Liters in reserve, on vehicles that have it. | 50 – 300 % | +25 / +50 / +100 % |
| Infinite reserve | The reserve never runs out. | Yes / No | – |

For a vehicle that uses no fuel at all, turn on no-limits mode and set consumption to 0.

### Suspension

| Setting | What it does | Allowed | Low / Medium / High |
|---|---|---|---|
| Suspension height | Raises or lowers the body. There are values per axle and for the trailer. | 0 – 1.5 m | +10 / +25 / +50 % |
| Suspension stiffness | Stiffer sinks less under load, but bounces more. | 40 – 300 % | +6 / +14 / +22 % |
| Damping | Slows the rebound. Too much gives a rigid ride. | 30 – 800 % | +4 / +9 / +15 % |
| Center of mass · height | Negative is lower: it rolls over less. | −1.5 – 1 m | −0.3 / −0.6 / −0.9 m |
| Center of mass · front/back | Positive moves the weight forward. | −2 – 2 m | 0.2 / 0.4 / 0.6 m |
| Center of mass · sideways | Moves the weight to one side. | −1 – 1 m | – |
| Wheel track · axle N | Positive moves the wheels outwards, the same on both sides. | −0.3 – 0.5 m | 0.1 / 0.2 / 0.3 m |

### Gearbox

| Setting | What it does | Allowed | Low / Medium / High |
|---|---|---|---|
| Gear N · wheel spin | Speed of each gear. The last one sets top speed. | 70 – 160 % | +10 / +20 / +35 % |
| Gear N · minimum and maximum speed | The km/h at which the automatic gearbox shifts. | 0 – 200 km/h | – |
| High gear, low gear and reverse | Speed of these gears. | 85 – 112 % | +3 / +6 / +10 % |
| Wait before shifting | Seconds it waits. Lower shifts sooner. | 70 – 130 % | −10 / −20 / −30 % |
| Wait before upshifting, before downshifting and through neutral | The same for each case. | 75 – 125 % | −6 / −12 / −20 % |
| Clutch switching time | Seconds without push on each shift. | 75 – 125 % | −6 / −12 / −20 % |

### Steering

| Setting | What it does | Allowed | Low / Medium / High |
|---|---|---|---|
| Steering wheel speed | How fast the wheels turn. Too high is twitchy at speed. | 80 – 120 % | +4 / +8 / +12 % |
| Steering return to centre | How fast it straightens by itself. | 80 – 120 % | +4 / +8 / +12 % |
| Steering angle · axle N | Degrees each axle steers. See [section 7](#7-rear-wheel-steering). | −45 – 45° | – |

### Drivetrain

| Setting | What it does | Options |
|---|---|---|
| All-wheel drive | Every axle pushes. | Always on / Driver controlled / Always off |
| Differential lock | The wheels on each axle turn together. | Always on / Driver controlled / Always off |
| Low range available | Lets you use low gear (L). | Yes / No |
| Drive · axle N | What the engine does with that axle, trailers included. See [section 6](#6-unlock-drive-on-an-axle). | Always / Only with all-wheel drive / Not driven |

### Work equipment: roadworks and sand

| Setting | What it does | Allowed | Low / Medium / High |
|---|---|---|---|
| Paver working width | Asphalt strip it lays. Factory: 5.25 or 6.6 m. | 0.5 – 1,000 m | ×1.5 / ×2.5 / ×4 |
| Dump truck working width | Sand strip it leaves when unloading on the move. Factory: 1.3 m. | 0.5 – 1,000 m | ×1.5 / ×2.5 / ×4 |
| Sand carrying capacity | Tonnes with a full bed. More sand, more weight. | 75 – 125 % | +5 / +10 / +20 % |
| Sand operating distance | Reach of the sand supply, not the spreading width. | 20 – 10,000 m | +25 / +50 / +100 % |
| Required valid sand ratio (ZIKZ 605E) | Sand the ground must have before it can work. 0 removes the requirement. | 0 – 1 | 0.2 / 0.1 / 0 |
| Sand detection radius (ZIKZ 605E) | Area where it looks for that sand. Factory: 6 m. | 1 – 20 m | 8 / 12 / 20 m |

### Work equipment: cranes, winch and magnet

| Setting | What it does | Allowed |
|---|---|---|
| Crane: slewing and reach speed | How fast it slews and moves the boom. | 50 – 300 % |
| Crane: vertical speed | How fast it rises, lowers and unfolds. | 50 – 300 % |
| Crane: joint limit | Rotation cap for the boom. Raise it if the speeds make no difference. | 50 – 300 % |
| Crane: telescopic boom speed | How fast it extends and retracts. | 50 – 300 % |
| Crane: cable length | Meters of cable and hook-up zone. | 50 – 400 % |
| Crane: cable strength | How firmly it holds the load. Too high can make it jerk. | 50 – 400 % |
| Crane: hook-up zone radius | Ground area where it looks for loads. | 50 – 300 % |
| Articulated arms: speed | Speeds up every motorized joint at once. | 50 – 300 % |
| Winch: reach, force and speed | Meters of cable, pull and reel-in speed. | 50 – 400 % |
| Magnet: maximum free load (EPEC MAG240) | Weight it lifts without tilting the crane. Factory: 20 % of the truck's weight. | 50 – 500 % |
| Magnet: holding force (EPEC MAG240) | Force before the load drops off. Factory: 5.6 kN. | 50 – 500 % |

On all of these, Low / Medium / High are +5 / +10 / +20 %. Go up little by little: a boom that is too fast is harder to control.

### Water (experimental)

| Setting | What it does | Allowed |
|---|---|---|
| Flood check height | Higher handles deeper water. | −1 – 5 m |
| Water warning level | When the warning appears (0.75 = at 75 % of that height). | 0.1 – 1 |
| Time to flood | Seconds underwater before it floods. | 0.5 – 30 s |
| Cockpit water warning height | Higher makes the warning appear later. | −3 – 3 m |

## 12. The other tools

### My modifications

Keeps all your changes as a recipe.

- **Check**: compares the recipe with the game.
- **Apply to game**: puts your changes back, for example after an update.
- **Back to previous copy** and **Restore factory PAK**: undo changes.
- **Import recipe / Export**: save your setup or share it.
- **Shop · fuel cistern**: capacity (1,500 L from the factory), infinite cistern, and purchase and sale prices.

### Mods

Drop the Nexus `.zip` as downloaded. Roadforge makes a backup, warns you if it clashes with another mod and re-applies your changes on top.

### Save games

- Money, XP, company name, unlocked trucks and maps.
- Base resources and service tokens for each map.
- **Difficulty**: fuel, convoys, economy, bridges, evacuation, quarries, prices and concrete consumption. Changing it mid-game is experimental.
- Clear fog and mark buildings as discovered (experimental).
- DLC maps are only unlocked if you tick them by hand.
- A backup of the save is made before saving.

### Infinite sand (F9)

1. Turn it on in Roadforge or press **F9** in game.
2. Keep Roadforge open; it can be minimized or in the tray.
3. Load some sand, raise the bed and keep it raised to unload non-stop.

The **Full** level is the recommended one. **Weightless sand** drops the load to 5 % of its weight and helps tracked dump trucks turn.

### Free roads

Lets you dump sand, level, pave and roll in protected areas of the map. Use it in single-player and with a backup of your save. Do not bury garages, loading areas or convoy routes. **Turning it off does not remove sand or asphalt you have already placed.**

### Speedometer (F10)

A speedometer and tachometer on top of the game, in 8 styles. **F11** lets you move them, resize them with the mouse wheel and change the style with the arrow keys. The game must be in **"Borderless window"**.

## 13. If something goes wrong

| Problem | Fix |
|---|---|
| It will not let me save | Close ROADCRAFT. If it warns about the range, go back to an allowed value. |
| I cannot see the change in game | Make sure you pressed "Save changes" and that you are using that same version of the vehicle (rusty, restored, new). |
| The vehicle behaves oddly | Press "↺ Original" on the last setting you changed. |
| I want to start over with a vehicle | "Restore all original". For the wheels, "Restore original wheels". |
| The game updated and my changes are gone | My modifications → Check → Apply to game. |
| The game does not start or crashes | My modifications → Restore factory PAK. If it still fails, verify the game files in Steam. |
| A setting is missing | That vehicle does not have it in the game files. |

More details in the [recovery guide](RESTAURACION.md#recover-roadcraft-after-applying-earlier-adjustments). If you find a bug, open an [issue on GitHub](https://github.com/KillNagaThul/Roadforge/issues) with the vehicle, the setting, the value and what happened.

---

Factory values and limits come from Roadforge 8.0.0. A ROADCRAFT update may change them. Roadforge is an unofficial tool.
