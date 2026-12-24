// Prepara una versión de Mitzi para publicarla en GitHub Releases:
//   1. el instalador de Windows   release/Mitzi-Setup-x.y.z.exe
//   2. el APK firmado             release/Mitzi-x.y.z.apk
//   3. SHA256SUMS.txt             la huella de cada archivo: la app la comprueba antes de
//                                 instalar una actualización (si no coincide, no instala)
//   4. SHA256SUMS.txt.sig         tu firma de esas huellas (si ya creaste la llave: npm run llave:firma)
//
// Uso:
//   npm version patch          sube el número (patch = arreglos, minor = novedades, major = cambios grandes)
//   docs/versiones/x.y.z.md     las novedades de esa versión (opcional)
//   npm run publicar           arma los archivos en release/
//   npm run publicar -- --subir   además crea la versión en GitHub (queda pública) con `gh`
import { execSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { keyProperties, root, version } from './entorno.mjs'
import { publicKey, sign } from './firma.mjs'

const run = cmd => execSync(cmd, { stdio: 'inherit', cwd: root })
const v = version()
const dir = path.join(root, 'release')

if (!fs.existsSync(keyProperties)) {
  console.error('\nFalta tu llave de firma de Android. Créala una sola vez con:  npm run llave\n')
  process.exit(1)
}

run('npm run instalador')
run('node scripts/android.mjs --release')

const files = [`Mitzi-Setup-${v}.exe`, `Mitzi-${v}.apk`]
for (const f of files) if (!fs.existsSync(path.join(dir, f))) throw new Error(`No se generó ${f}`)
const sums = files.map(f => `${crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, f))).digest('hex')}  ${f}`)
fs.writeFileSync(path.join(dir, 'SHA256SUMS.txt'), sums.join('\n') + '\n')
// con llave pública en la app, la versión tiene que ir firmada (si no, la app no la instalaría)
const signed = !!publicKey()
fs.rmSync(path.join(dir, 'SHA256SUMS.txt.sig'), { force: true })
if (signed) sign(path.join(dir, 'SHA256SUMS.txt'))
else console.log('\nAviso: todavía no tienes llave de firma (npm run llave:firma); la versión sale sin firmar.')
const published = [...files, 'SHA256SUMS.txt', ...(signed ? ['SHA256SUMS.txt.sig'] : [])]

console.log(`\nVersión ${v} lista en release/:\n  ${published.join('\n  ')}\n`)

const assets = published.map(f => `"release/${f}"`).join(' ')
// novedades escritas a mano (las muestra la app al avisar de la actualización); si no hay, las de GitHub
const notes = path.join(root, 'docs', 'versiones', `${v}.md`)
const notesArg = fs.existsSync(notes) ? `--notes-file "${path.relative(root, notes)}"` : '--generate-notes'
const command = `gh release create v${v} ${assets} --title "Mitzi ${v}" ${notesArg}`
if (process.argv.includes('--subir')) {
  run(command)
  console.log('\nPublicada. Las apps instaladas la verán al abrirse.')
  // el .deb de Ubuntu no se puede armar en Windows: lo arma y lo sube GitHub Actions
  console.log('GitHub Actions agrega Mitzi-' + v + '.deb y su huella en unos minutos (pestaña Actions › Linux).\n')
} else {
  console.log(`Para publicarla (queda pública en GitHub):\n  npm run publicar -- --subir\no a mano:\n  ${command}\n`)
}
