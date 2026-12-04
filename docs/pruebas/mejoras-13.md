# Pruebas: arreglos de la auditoría

Cinco arreglos que no se ven al usar Mitzi; estas pruebas confirman que todo sigue igual y que lo arreglado funciona.

| # | Haz esto | Debe pasar |
|---|---|---|
| 1 | En la PC (o el teléfono), lee un libro pasando página cada pocos segundos durante 2 minutos y cierra Mitzi enseguida (la X en la PC; deslizarla fuera de recientes en Android) | Al volver a abrir, Tu lectura cuenta esos minutos (antes podían perderse todos) |
| 2 | Lee un poco, pulsa Inicio en el teléfono (Mitzi queda en segundo plano) y ciérrala desde recientes | También se guardaron los minutos |
| 3 | Sincroniza la PC, el teléfono y la tablet como siempre | Igual que antes: avances, notas, colecciones y días llegan a todos |
| 4 | Vincula un equipo nuevo con el código | Se vincula normal |
| 5 | En el teléfono viejo, agrega una carpeta con un PDF muy grande | Si tarda mucho, sale en «no se pudo leer», pero al terminar aparece en la biblioteca y no gris |
| 6 | En la PC: `node scripts/probar-union.mjs` | «todas las pruebas pasaron» |
