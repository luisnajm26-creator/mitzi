# Pruebas: actualizar en Ubuntu (contraseña)

Antes la actualización decía «hace falta tu contraseña» sin mostrar ninguna ventana: `pkexec` salía con 127 porque el sistema no encontraba quién pidiera la contraseña para Mitzi. Ahora, si `pkexec` no puede pedirla, el paquete (ya comprobado) se deja en `~/Descargas` y se abre con el instalador de Ubuntu, que la pide por su cuenta.

Para probar sin publicar otra versión: `--probar-actualizacion` hace que Mitzi ofrezca la última versión publicada aunque ya la tengas (la reinstala). Ojo: eso instala la versión publicada (la 0.3.2, sin este arreglo); después vuelve a instalar el paquete de prueba si quieres repetir.

Paquete de prueba: GitHub › **Actions › Linux** › la ejecución más reciente › **Artifacts › mitzi-ubuntu**.

| # | Haz esto | Debe pasar |
|---|---|---|
| 1 | Instala el paquete de prueba: `sudo apt install ./Mitzi-0.3.2.deb` | Se instala encima de la que tienes |
| 2 | En la terminal: `systemd-run --user --scope mitzi --probar-actualizacion` (así se abre igual que desde el menú) | Abre Mitzi; la terminal se queda mostrando sus mensajes |
| 3 | Configuración › Actualizaciones › Buscar actualizaciones › Actualizar | O sale la **ventana del sistema que pide tu contraseña** (y al escribirla Mitzi se cierra y se vuelve a abrir), o se abre el **instalador de Ubuntu** con Mitzi 0.3.2 y el aviso «toca Instalar…» |
| 4 | Si se abrió el instalador: toca Instalar y escribe tu contraseña | Se instala; vuelve a abrir Mitzi desde el menú |
| 5 | Si en el paso 3 salió un error: copia lo que dice la terminal en la línea `pkexec no pudo instalar (…)` y mándamelo | — |
| 6 | Repite 1 a 3 con la ventana de la contraseña abierta, pero tócale «Cancelar» | Mitzi dice «cancelaste la ventana de la contraseña» y sigue abierta |
| 7 | Repite 1 a 3 abriendo con `mitzi --probar-actualizacion` (sin `systemd-run`) | Igual que en el paso 3 |

Si el instalador de Ubuntu no sabe abrir el paquete (se abre otra app), el `.deb` igual queda en `~/Descargas`: `sudo apt install ~/Descargas/Mitzi-0.3.2.deb`.
