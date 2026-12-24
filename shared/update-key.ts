/**
 * Parte pública de la llave con la que el autor firma SHA256SUMS.txt (ver scripts/firma.mjs).
 * La escribe `npm run llave:firma`. Vacía: todavía no hay llave y las actualizaciones se
 * comprueban solo con las huellas; con llave, una actualización sin firma válida no se instala.
 */
export const UPDATE_PUBLIC_KEY = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEsiganjCgezfG1ngha0LVRfwkSyP/1eCFCxJzEPdx+FADqZSF90x64J+eOvbbfNvYn0OYv7mWptO11osefVrEkA=='
