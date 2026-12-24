// Firma de las actualizaciones: SHA256SUMS.txt lleva al lado SHA256SUMS.txt.sig, hecha con TU llave.
// Así una actualización solo se instala si la publicaste tú, aunque alguien entrara a tu cuenta
// de GitHub y cambiara los archivos y sus huellas.
//
//   npm run llave:firma               crea la llave (una sola vez) en ~/.mitzi/ y pone su parte
//                                     pública en shared/update-key.ts y en UpdateKey.java
//   node scripts/firma.mjs firmar F   escribe F.sig (lo usan `npm run publicar` y GitHub Actions)
//   node scripts/firma.mjs comprobar F   revisa F.sig con la llave pública del repositorio
//
// ECDSA P-256 con SHA-256: lo entienden Node y todos los Android (Ed25519 solo desde Android 13).
// La llave privada NUNCA va al repositorio. HAZ UN RESPALDO de ~/.mitzi junto con la del APK.
// GitHub Actions la lee del secreto MITZI_FIRMA (el texto completo del archivo .pem).
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { keyDir, root } from './entorno.mjs'

const privateFile = path.join(keyDir, 'firma-actualizaciones.pem')
const tsFile = path.join(root, 'shared', 'update-key.ts')
const javaFile = path.join(root, 'android/app/src/main/java/io/github/luisnajm26creator/mitzi/UpdateKey.java')

/** La llave pública que trae la app (vacía hasta que el autor crea la suya). */
export function publicKey() {
  return /UPDATE_PUBLIC_KEY = '([^']*)'/.exec(fs.readFileSync(tsFile, 'utf8'))?.[1] ?? ''
}

export function sign(file) {
  const pem = process.env.MITZI_FIRMA || (fs.existsSync(privateFile) && fs.readFileSync(privateFile, 'utf8'))
  if (!pem) throw new Error('No encuentro tu llave de firma. Créala una sola vez con:  npm run llave:firma')
  const signature = crypto.sign('sha256', fs.readFileSync(file), crypto.createPrivateKey(pem))
  fs.writeFileSync(`${file}.sig`, signature.toString('base64') + '\n')
  if (!verify(file)) throw new Error('La firma no coincide con la llave pública del repositorio: ¿es otra llave?')
}

export function verify(file, key = publicKey()) {
  if (!key) return false
  const signature = Buffer.from(fs.readFileSync(`${file}.sig`, 'utf8').trim(), 'base64')
  return crypto.verify('sha256', fs.readFileSync(file), { key: Buffer.from(key, 'base64'), format: 'der', type: 'spki' }, signature)
}

function create() {
  if (fs.existsSync(privateFile)) {
    console.log(`\nYa tienes una llave de firma en ${privateFile}. No se crea otra (cambiarla rompería las actualizaciones).\n`)
    return
  }
  const { privateKey, publicKey: pub } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' })
  fs.mkdirSync(keyDir, { recursive: true })
  fs.writeFileSync(privateFile, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 })
  const b64 = pub.export({ type: 'spki', format: 'der' }).toString('base64')
  fs.writeFileSync(tsFile, fs.readFileSync(tsFile, 'utf8').replace(/UPDATE_PUBLIC_KEY = '[^']*'/, `UPDATE_PUBLIC_KEY = '${b64}'`))
  fs.writeFileSync(javaFile, fs.readFileSync(javaFile, 'utf8').replace(/PUBLIC_KEY = "[^"]*"/, `PUBLIC_KEY = "${b64}"`))
  console.log(`
Llave de firma creada:
  privada (no la compartas):  ${privateFile}
  pública (va en la app):     shared/update-key.ts y UpdateKey.java

Ahora:
  1. Haz un respaldo de la carpeta ${keyDir} (USB o tu nube), junto a la llave del APK.
  2. Dale la llave a GitHub Actions (firma el .deb de Ubuntu):
       gh secret set MITZI_FIRMA --body (Get-Content "${privateFile}" -Raw)     (PowerShell)
       gh secret set MITZI_FIRMA < "${privateFile}"                            (Bash, en Ubuntu)
  3. Haz commit de shared/update-key.ts y UpdateKey.java (solo la parte pública).
Desde la versión que lleve esa llave, Mitzi solo instala actualizaciones firmadas.
`)
}

const [command, file] = process.argv.slice(2)
if (command === 'crear') create()
else if (command === 'firmar' && file) {
  sign(file)
  console.log(`Firmado: ${file}.sig`)
} else if (command === 'comprobar' && file) {
  const ok = verify(file)
  console.log(ok ? 'La firma es válida.' : 'La firma NO es válida.')
  process.exit(ok ? 0 : 1)
} else if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  console.log('Uso: node scripts/firma.mjs crear | firmar <archivo> | comprobar <archivo>')
}
