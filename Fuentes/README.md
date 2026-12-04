# Fuentes y reconstrucción de Roadforge 7.0.7

Esta carpeta contiene los módulos de Roadforge que se mantienen sobre el paquete de Electron publicado. La reconstrucción parte de la **primera publicación V7.0.7** y conserva el entorno de ejecución y los recursos de esa distribución.

1. Extrae el instalador anterior con 7-Zip, sin ejecutarlo. Trabaja sobre una copia de la carpeta de programa extraída que contiene el ejecutable de Roadforge y `resources/app.asar`. Excluye la carpeta temporal del instalador `$PLUGINSDIR`.
2. Guarda el `app.asar` anterior con otro nombre, fuera de la carpeta que se instalará. Su SHA-256 esperado es `ef1ec335e38bd8889a2d8e8233cfd4a1fe0e30e349a6a30d6a74a57a0b64ec18`.
3. Ejecuta `node Fuentes/reconstruir-asar.cjs <app.asar-anterior> <carpeta-app>/resources/app.asar` con Node.js. El script valida la entrada, retira la receta precargada y conserva los demás recursos del paquete. El SHA-256 de referencia para la corrección publicada es `8f6c3e2c52d6aa7bfe55e9cbd7ca15994c237fcce47cc6758a93faa7e111bf56`.
4. Para generar el instalador, coloca la carpeta extraída y corregida con el nombre `app` junto a `instalar.nsi` en una carpeta de trabajo. Copia al mismo nivel `rf.ico`, `cabecera.bmp` y `lateral.bmp` desde `marca/`. Compila `instalar.nsi` con NSIS 3.13.

`rf-original-values.json` contiene valores de los ajustes del inspector extraídos de la referencia original. Abarca 207 configuraciones de vehículos, incluidas variantes. El PAK y las recetas privadas se quedan fuera del repositorio. La referencia tiene SHA-256 `492989dbf654698b13a42afe3be15b6ffbbcbf7bd9eb95305f05d77e47d72b90`; si se cambia la versión de ROADCRAFT, revisa la compatibilidad y actualiza la referencia con el PAK de fábrica correspondiente.

Consulta [la guía de restauración](../docs/RESTAURACION.md) si ya se habían aplicado ajustes con una versión anterior.
