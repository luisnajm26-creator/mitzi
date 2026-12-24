# Pruebas: voces neuronales, firma de actualizaciones y licencia GPL

Prueba en la PC y en «Mitzi Prueba» (`release/Mitzi-0.3.3-prueba.apk`), no en tu Mitzi oficial. Cada voz pesa 60–115 MB: descárgalas con Wi-Fi.

| # | Haz esto | Debe pasar |
|---|---|---|
| 1 | Configuración › Voces neuronales › Descargar en «Ald (México)» | Avanza el porcentaje y queda «Quitar» (en la PC tardó unos 10 s) |
| 1b | Toca «Escuchar» en una voz descargada; luego en otra | Lee una frase de prueba con esa voz (unos 2 s en empezar); «Detener» la corta. Sirve para comparar las 7 voces en español y las 15 en inglés (cada una lee la frase en su idioma) |
| 2 | Abre un libro › Leer en voz alta › en el selector elige «Ald (México) · neuronal» y toca Leer | Lee con una voz casi humana y resalta cada oración. Dentro de un párrafo casi no hay silencio; al cambiar de párrafo, una pausa corta |
| 3 | En el teléfono (Pura 70 Ultra y MatePad), lo mismo | Lee sin trabarse. **Anota cuánto tarda en empezar y si hay pausas largas entre oraciones**: es la prueba más importante, el teléfono genera la voz más lento que la PC |
| 4 | Cambia la velocidad a 1.5× | Lee más rápido sin cambiar el tono |
| 5 | Pausa, reanuda y salta a la oración siguiente | Repite la oración pausada y sigue normal |
| 6 | Descarga otra voz (Davefx) y cambia entre las dos en el selector | Cada una lee con su voz (no se queda la primera) |
| 7 | Activa el modo avión y lee con una voz ya descargada | Lee igual: las voces funcionan sin internet |
| 8 | Configuración › Voces neuronales › Quitar en una voz | Desaparece del selector de la barra de lectura |
| 9 | Ve a la última página de un capítulo y toca Leer en voz alta | Ya no falla: empieza a leer (desde el inicio del capítulo) |
| 10 | Acerca de › Créditos y licencias | Dice «licencia GPL 3 (o posterior)» y aparecen Piper, espeak-ng, ONNX Runtime, las voces y Project Gutenberg |
| 11 | En GitHub, la página del repositorio | Muestra la licencia GPL-3.0 |
| 12 | Al publicar la próxima versión (`npm run publicar -- --subir`) | En release/ aparece también `SHA256SUMS.txt.sig`, y unos minutos después GitHub Actions sube el `.deb` y vuelve a firmar (pestaña Actions › Linux, sin errores) |
| 13 | Con esa versión instalada, cuando salga la siguiente | Se actualiza normal. Si alguien subiera huellas sin tu firma, diría «La versión no trae una firma válida del autor» y no instalaría |
| 14 | En la PC: `node scripts/probar-rutas.mjs` (después de `npm run build`) | «Todos los casos se comportan como deben», con los casos de firma |
