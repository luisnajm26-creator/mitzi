# Pruebas: siete ideas nuevas

Voces naturales sin pausas, «Para recordar», vocabulario, estantes que se llenan solos, calificaciones, «Mi año en Mitzi», la portada que vuela y libros gratis de Project Gutenberg.

Prueba en la PC y en «Mitzi Prueba» (`release/Mitzi-0.3.3-prueba.apk`), no en tu Mitzi oficial.

| # | Haz esto | Debe pasar |
|---|---|---|
| 1 | PC con tu servidor de voz abierto: lee en voz alta con una voz «natural» un párrafo largo | Entre oraciones del mismo párrafo casi no hay silencio (antes, una pausa en cada una). Al cambiar de párrafo sigue una pausa corta |
| 2 | Mientras lee, pausa y reanuda; luego salta a la oración siguiente | Repite la oración pausada y sigue normal; ninguna oración sale con la voz del sistema |
| 3 | Subraya frases en dos o tres libros. Abre Tu lectura (botón de gráfica) | Arriba aparece «Para recordar» con hasta 3 frases de libros distintos, con su nota y su libro |
| 4 | Cierra y vuelve a abrir Tu lectura el mismo día | Son las mismas frases. Al día siguiente cambian |
| 5 | En un libro selecciona una o dos palabras y toca «Definir» (ícono de libro) | Se abre el diccionario como siempre. En Tu lectura, «Tu vocabulario» muestra esa palabra sin signos ni mayúsculas |
| 6 | En «Tu vocabulario» toca una palabra, y luego la × de otra | La primera abre su definición; la segunda desaparece y no vuelve al reabrir |
| 7 | Abre el buscador › Agrupar › «Colecciones y estantes» | Arriba: «Seguir leyendo», «Agregados este mes», «Tus favoritos» (si calificaste con 4 o 5) y «Terminados»; después tus colecciones |
| 8 | En un estante toca «Ver en el carrusel» | El carrusel muestra solo esos libros y arriba dice «Estante: …»; la × vuelve a todos |
| 9 | Llega al final de un libro que no calificaste | Abajo sale «¿Qué te pareció?»: elige estrellas, escribe algo y Guardar. No vuelve a salir |
| 10 | Llega al final de otro y toca «Ahora no» | Se cierra y no vuelve a preguntar por ese libro |
| 11 | En la biblioteca, pon en el centro un libro terminado | Bajo el avance salen estrellas; tocar una cambia la calificación (tocar la misma la quita) |
| 12 | Sincroniza la PC y el teléfono | Las palabras y las calificaciones llegan al otro equipo; el aviso dice «Llegaron … palabras/calificaciones» |
| 13 | Tu lectura › Compartir | Hasta el 7 de enero aparece primero «Mi año»: barras de enero a diciembre, días leyendo, libros terminados, mejor racha y lo que más leíste. Revisa Historia y Cuadrada |
| 14 | Abre el buscador y toca la portada de un libro | La portada vuela hasta el centro del carrusel y se desvanece mientras el carrusel llega a ese libro |
| 15 | En el buscador toca «Libros gratis» | Lista de libros en español más descargados de Project Gutenberg, con portada y autor |
| 16 | Busca «galdós» o «cervantes»; cambia a Inglés y a Todos; baja y toca «Más resultados» | Resultados de cada idioma; «Más resultados» agrega otros sin repetir |
| 17 | En la PC toca «Descargar» en un libro | Dice «Bajando…» y luego «En tu biblioteca»; el libro aparece en el carrusel y el archivo está en Documentos/Mitzi Libros |
| 18 | En el teléfono haz lo mismo | Igual, el libro aparece en la biblioteca (se guarda dentro de Mitzi, como los que abres con «Abrir con Mitzi») |
| 19 | Sin internet, abre «Libros gratis» | Avisa que no se pudo conectar con Project Gutenberg, sin trabarse |
| 20 | Con la biblioteca vacía (o en una carpeta vacía de prueba) | Además de elegir carpeta, sale el botón «Libros gratis» |
| 21 | En la PC: `node scripts/probar-novedades.mjs` y `node scripts/probar-union.mjs` | «Novedades: todo bien» y «todas las pruebas pasaron» |
