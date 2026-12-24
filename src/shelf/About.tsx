import { useState } from 'react'
import { AUTHOR, CREDITS, REPO } from '../app/author'
import { checkForUpdate, useUpdates } from '../app/updates'
import { platform } from '../platform'
import { Icon, type IconName } from '../ui/Icon'

function LinkButton({ icon, label, url, primary }: { icon: IconName; label: string; url: string; primary?: boolean }) {
  return (
    <button className={primary ? 'read-button about-link' : 'ghost-button about-link'} onClick={() => platform.openExternal(url)}>
      <Icon name={icon} size={18} />
      {label}
    </button>
  )
}

/** «Buscar actualizaciones»: pregunta ahora (sin esperar al día siguiente). */
export function UpdateCheck() {
  const [status, setStatus] = useState<string | null>(null)
  const found = useUpdates(s => s.info)
  const check = async () => {
    setStatus('Buscando…')
    try {
      const info = await checkForUpdate(true)
      setStatus(info ? `Hay una versión nueva: ${info.version}. Mira el aviso en la biblioteca.` : 'Tienes la última versión.')
    } catch {
      setStatus('No se pudo consultar (¿sin internet?).')
    }
  }
  return (
    <div className="about-update">
      <button className="ghost-button small" onClick={check}>
        Buscar actualizaciones
      </button>
      <span>{found && !status ? `Versión ${found.version} disponible` : status}</span>
    </div>
  )
}

/** El texto completo de todas las licencias (licencias.txt, que se genera al compilar). */
function LicenseText() {
  const [text, setText] = useState<string | null>(null)
  const show = async () => {
    try {
      const res = await fetch('./licencias.txt')
      setText(res.ok ? await res.text() : 'El archivo de licencias se genera al compilar la app (npm run build).')
    } catch {
      setText('No se pudo abrir el archivo de licencias.')
    }
  }
  if (text === null)
    return (
      <button className="ghost-button small about-license-button" onClick={show}>
        Ver el texto completo de las licencias
      </button>
    )
  return <pre className="about-license-text">{text}</pre>
}

/** Quién hizo Mitzi, cómo contactarlo y con qué piezas de código abierto está hecha (en Configuración). */
export function AboutContent() {
  // sin correo configurado, el contacto lleva al perfil de GitHub
  const contact = AUTHOR.email ? `mailto:${AUTHOR.email}?subject=${encodeURIComponent('Proyecto (desde Mitzi)')}` : AUTHOR.github

  return (
    <div className="about">
      <div className="about-app">
        <img src="./icon.svg" alt="" className="about-icon" draggable={false} />
        <div>
          <div className="about-name">Mitzi</div>
          <div className="about-version">Versión {__MITZI_VERSION__}</div>
        </div>
      </div>
      <p className="sheet-note">Lector de libros electrónicos y cómics, libre y de código abierto. No trae libros: tú agregas los tuyos y Mitzi los encuentra sola.</p>

      <section className="about-card">
        <div className="about-label">Hecho por</div>
        <div className="about-author">{AUTHOR.name}</div>
        {AUTHOR.tagline && <p className="about-tagline">{AUTHOR.tagline}</p>}
        <div className="about-actions">
          <LinkButton primary icon="mail" label="¿Tienes un proyecto? Hablemos" url={contact} />
          <LinkButton icon="code" label="GitHub" url={AUTHOR.github} />
          {AUTHOR.linkedin && <LinkButton icon="user" label="LinkedIn" url={AUTHOR.linkedin} />}
        </div>
      </section>

      <p className="about-ai">
        Mitzi se hizo con ayuda de Claude (IA): la idea, el diseño y las pruebas son del autor; la IA escribió gran parte del código.
      </p>

      <div className="about-actions">
        <LinkButton icon="code" label="Código fuente" url={REPO} />
        <LinkButton icon="bug" label="Reportar un problema" url={`${REPO}/issues/new`} />
        {AUTHOR.support && <LinkButton icon="heart" label="Apoyar el proyecto" url={AUTHOR.support} />}
      </div>

      <details className="about-credits">
        <summary>Privacidad</summary>
        <p className="sheet-note">
          Mitzi no tiene cuentas ni anuncios y no recoge ningún dato: tus libros, tu avance, tus notas y tus estadísticas se
          quedan en este dispositivo. Solo se conecta a internet para buscar actualizaciones (una vez al día, a GitHub) y
          cuando tú pides definir o traducir algo (abre la RAE o DeepL con el texto que elegiste). Las voces naturales, si las
          configuras, hablan con un servidor de tu propia PC. Al sincronizar, los datos van directo de un equipo a otro por tu
          Wi-Fi, cifrados con una llave que solo tienen los equipos que vinculaste: no pasan por internet. Los libros no
          pueden ejecutar código dentro de Mitzi.
        </p>
      </details>

      <details className="about-credits">
        <summary>Créditos y licencias</summary>
        <p className="sheet-note">Mitzi es software libre con licencia GPL 3 (o posterior) y usa estas piezas de código abierto:</p>
        <ul>
          {CREDITS.map(c => (
            <li key={c.name}>
              <button className="about-credit" onClick={() => platform.openExternal(c.url)}>
                <span>
                  <strong>{c.name}</strong>
                  <small>{c.what}</small>
                </span>
                <span className="badge">{c.license}</span>
              </button>
            </li>
          ))}
        </ul>
        <LicenseText />
      </details>
    </div>
  )
}
