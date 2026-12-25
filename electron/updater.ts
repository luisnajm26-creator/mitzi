import { app, net, shell } from 'electron'
import { spawn } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { UpdateInfo } from '../shared/native-api.js'
import { UPDATE_PUBLIC_KEY } from '../shared/update-key.js'
import { isReleaseFile, signatureOk } from './release.js'


const linux = process.platform === 'linux'

/**
 * Descarga el instalador nuevo (Windows) o el paquete .deb (Ubuntu), comprueba su huella
 * SHA-256 contra el SHA256SUMS.txt publicado y lo instala: reemplaza la app y la vuelve a abrir.
 */
export async function installUpdate(info: UpdateInfo, onProgress: (fraction: number) => void): Promise<'installing' | 'opened-installer'> {
  if (!app.isPackaged) throw new Error('Las actualizaciones solo se instalan en la app instalada, no en desarrollo.')
  // en Ubuntu solo se actualiza la que se instaló con el paquete (vive en /opt/Mitzi)
  if (linux && !process.execPath.startsWith('/opt/Mitzi/'))
    throw new Error('Esta copia de Mitzi no se instaló con el paquete .deb: descarga la versión nueva de GitHub.')
  // solo archivos de las versiones publicadas de este repositorio
  const pattern = linux ? /^Mitzi-\d+\.\d+\.\d+\.deb$/ : /^Mitzi-Setup-\d+\.\d+\.\d+\.exe$/
  if (!pattern.test(info.name) || !isReleaseFile(info.url, info.name) || !isReleaseFile(info.sumsUrl, 'SHA256SUMS.txt'))
    throw new Error('Dirección de actualización no permitida.')

  const sumsRes = await net.fetch(info.sumsUrl)
  if (!sumsRes.ok) throw new Error(`No se pudieron leer las huellas de la versión (${sumsRes.status}).`)
  const sumsBytes = new Uint8Array(await sumsRes.arrayBuffer())
  // con llave del autor en la app, las huellas tienen que venir firmadas por él
  if (UPDATE_PUBLIC_KEY) {
    const sigUrl = `${info.sumsUrl}.sig`
    if (!isReleaseFile(sigUrl, 'SHA256SUMS.txt.sig')) throw new Error('Dirección de actualización no permitida.')
    const sigRes = await net.fetch(sigUrl)
    if (!sigRes.ok || !signatureOk(sumsBytes, await sigRes.text(), UPDATE_PUBLIC_KEY))
      throw new Error('La versión no trae una firma válida del autor: no se instaló.')
  }
  const sums = new TextDecoder().decode(sumsBytes)
  const expected = sums
    .split('\n')
    .map(line => line.trim().split(/\s+/))
    .find(parts => parts[1] === info.name)?.[0]
    ?.toLowerCase()
  if (!expected) throw new Error('La versión no trae la huella de su instalador.')

  const res = await net.fetch(info.url)
  if (!res.ok || !res.body) throw new Error(`No se pudo descargar la actualización (${res.status}).`)
  const total = Number(res.headers.get('content-length')) || 0
  // carpeta nueva con nombre al azar y solo para este usuario: en Linux /tmp lo comparten todas
  // las cuentas, y otra podría cambiar el paquete entre la comprobación y la instalación
  // (las de actualizaciones anteriores se borran; las de otra cuenta no se pueden, y se dejan)
  for (const old of fs.readdirSync(os.tmpdir()).filter(n => n.startsWith('mitzi-actualizacion')))
    try {
      fs.rmSync(path.join(os.tmpdir(), old), { recursive: true, force: true })
    } catch {
      // es de otra cuenta, o un instalador anterior sigue abierto
    }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mitzi-actualizacion-'))
  const file = path.join(dir, info.name)
  const out = fs.createWriteStream(file)
  const hash = crypto.createHash('sha256')
  const reader = res.body.getReader()
  let received = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    hash.update(value)
    received += value.length
    if (!out.write(value)) await new Promise(resolve => out.once('drain', resolve))
    if (total) onProgress(received / total)
  }
  await new Promise(resolve => out.end(resolve))

  if (hash.digest('hex') !== expected) {
    fs.rmSync(file, { force: true })
    throw new Error('La descarga no coincide con la huella publicada: no se instaló.')
  }
  if (linux) {
    const how = await installDeb(file)
    if (how === 'installing') {
      // el paquete ya reemplazó los archivos en /opt/Mitzi: se abre la versión nueva
      app.relaunch()
      setTimeout(() => app.quit(), 300)
    }
    return how
  }
  // el instalador de electron-builder: /S en silencio, --updated conserva accesos, --force-run la reabre
  spawn(file, ['/S', '--updated', '--force-run'], { detached: true, stdio: 'ignore' }).unref()
  setTimeout(() => app.quit(), 800)
  return 'installing'
}

/**
 * Instalar un .deb necesita permisos de administrador. Primero con pkexec: la ventana del sistema
 * pide la contraseña y Mitzi nunca la ve. Si pkexec no puede pedirla (por ejemplo, si el sistema
 * no encuentra quién muestre esa ventana para Mitzi: sale con 127 sin mostrar nada), el paquete
 * ya comprobado se deja en Descargas y se abre con el instalador de Ubuntu (App Center), que
 * pide la contraseña por su cuenta; al terminar, se vuelve a abrir Mitzi a mano.
 */
async function installDeb(file: string): Promise<'installing' | 'opened-installer'> {
  const result = await runPkexec(file)
  if (result.code === 0) {
    fs.rmSync(file, { force: true })
    return 'installing'
  }
  // 126: cerraste la ventana de la contraseña
  if (result.code === 126) {
    fs.rmSync(file, { force: true })
    throw new Error('No se instaló: cancelaste la ventana de la contraseña.')
  }
  // el motivo exacto queda en la consola (mitzi desde la terminal) para poder reportarlo
  console.error(`pkexec no pudo instalar (${result.code}): ${result.stderr}`)
  // dpkg sí corrió y falló: abrir el instalador no lo arreglaría
  if (result.code !== 127 && result.code !== null) {
    fs.rmSync(file, { force: true })
    throw new Error(`No se pudo instalar el paquete (código ${result.code}): ${result.stderr || 'sin detalle'}`)
  }
  const target = path.join(app.getPath('downloads'), path.basename(file))
  fs.copyFileSync(file, target)
  fs.rmSync(file, { force: true })
  const failure = await shell.openPath(target)
  if (failure) throw new Error(`No se pudo pedir la contraseña. El paquete quedó en ${target}: ábrelo para instalarlo.`)
  return 'opened-installer'
}

/** pkexec dpkg -i: el código de salida (null si pkexec no existe) y lo que escribió al fallar. */
function runPkexec(file: string) {
  return new Promise<{ code: number | null; stderr: string }>(resolve => {
    // --disable-internal-agent: sin terminal no hay dónde pedirla por texto
    const child = spawn('pkexec', ['--disable-internal-agent', 'dpkg', '-i', file], { stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', chunk => (stderr = (stderr + chunk).slice(-2000)))
    child.on('error', () => resolve({ code: null, stderr: 'no se encontró pkexec' }))
    child.on('exit', code => resolve({ code, stderr: stderr.trim() }))
  })
}
