/**
 * Política de seguridad del contenido (CSP): de dónde puede venir lo que carga la app.
 * La usan la PC (como encabezado, en electron/main.ts) y la página compilada (como <meta>, en
 * vite.config.ts), así que llega también a Android.
 *
 * Lo más importante es `script-src`: solo el código de Mitzi. Los capítulos de un EPUB se abren
 * en iframes que heredan esta política, así que si un libro trae JavaScript (en <script>, en un
 * .js aparte o en atributos como onerror) no corre: un libro malicioso no puede leer tus notas
 * ni mandar nada a ningún lado.
 */
export const CSP = [
  "default-src 'self'",
  // wasm: lo usa pdf.js para algunas imágenes de los PDF
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline' blob:",
  // Project Gutenberg: portadas y búsqueda del catálogo de libros gratis (solo imágenes y datos)
  "img-src 'self' blob: data: https://www.gutenberg.org",
  "font-src 'self' blob: data:",
  "media-src 'self' blob: data:",
  // GitHub: buscar actualizaciones; localhost: el servidor de voz en la misma PC
  // Hugging Face: descargar las voces neuronales (los modelos se guardan y se usan sin internet)
  "connect-src 'self' blob: data: https://api.github.com https://www.gutenberg.org https://huggingface.co https://*.hf.co http://localhost:* http://127.0.0.1:*",
  "worker-src 'self' blob:",
  "frame-src 'self' blob:",
  // nada de <object>/<embed> ni de cambiar la base de las direcciones desde un libro
  "object-src 'none'",
  "base-uri 'self'",
].join('; ')

/**
 * Para el encabezado de la PC: además, nadie puede meter la app dentro de un marco (protección
 * contra clickjacking). Va aparte porque en un <meta> el navegador la ignora y avisa en la
 * consola. Los capítulos del EPUB y las copias de la hoja que gira no se ven afectados.
 */
export const CSP_HEADER = `${CSP}; frame-ancestors 'none'`
