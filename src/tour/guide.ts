export const TOUR_STORAGE_KEY = 'cd_tour_v2'
export const CLOSE_MENUS_EVENT = 'cd-close-menus'
export const OPEN_CARPETAS_EVENT = 'cd-open-carpetas'
export const OPEN_ADMIN_EVENT = 'cd-open-admin'

export type GuideKind = 'welcome' | 'step' | 'end'
export type GuideMenu = 'carpetas' | 'admin'
export type PopoverSide = 'top' | 'right' | 'bottom' | 'left'

export type GuideStep = {
  kind: GuideKind
  route?: string
  menu?: GuideMenu
  targets?: string[]
  where?: string
  icon: string
  title: string
  body: string
  tip?: string
  side?: PopoverSide
  align?: 'start' | 'center' | 'end'
  /** Omit this step for system users, who cannot create folders. */
  skipForSystem?: boolean
}

type GuideActions = {
  next: () => void
  prev: () => void
  close: (save: boolean) => void
  jump: (index: number) => void
  dest: (path: string, save: boolean) => void
}

let actions: GuideActions | null = null

export function setGuideActions(next: GuideActions | null) {
  actions = next
}

export function isGuideCompleted() {
  return localStorage.getItem(TOUR_STORAGE_KEY) === '1'
}

export function rememberGuide() {
  localStorage.setItem(TOUR_STORAGE_KEY, '1')
}

type GuideStarter = (force: boolean) => void
let starter: GuideStarter | null = null

export function registerGuideStarter(fn: GuideStarter | null) {
  starter = fn
}

export function openAppGuide() {
  if (document.querySelector('.driver-active')) return
  starter?.(true)
}

export function waitForElement(selector: string, timeout = 4000) {
  return new Promise<void>((resolve) => {
    const started = performance.now()
    const tick = () => {
      if (document.querySelector(selector) || performance.now() - started > timeout) {
        resolve()
        return
      }
      requestAnimationFrame(tick)
    }
    tick()
  })
}

export function focusTarget(selectors: string[]): Element | undefined {
  const nodes = selectors
    .map((selector) => document.querySelector(selector))
    .filter((node): node is HTMLElement => node instanceof HTMLElement)
  const existing = document.getElementById('cd-tour-union')
  if (nodes.length === 0) return undefined
  if (nodes.length === 1) {
    existing?.remove()
    return nodes[0]
  }

  const rects = nodes.map((node) => node.getBoundingClientRect())
  const left = Math.min(...rects.map((rect) => rect.left))
  const top = Math.min(...rects.map((rect) => rect.top))
  const right = Math.max(...rects.map((rect) => rect.right))
  const bottom = Math.max(...rects.map((rect) => rect.bottom))
  const proxy = existing ?? document.createElement('div')
  proxy.id = 'cd-tour-union'
  proxy.style.position = 'fixed'
  proxy.style.pointerEvents = 'none'
  proxy.style.background = 'transparent'
  proxy.style.left = `${left}px`
  proxy.style.top = `${top}px`
  proxy.style.width = `${right - left}px`
  proxy.style.height = `${bottom - top}px`
  if (!existing) document.body.appendChild(proxy)
  return proxy
}

export function clearTourProxy() {
  document.getElementById('cd-tour-union')?.remove()
}

function carpetasBody(systemUser: boolean) {
  const create = systemUser
    ? ''
    : '<li><b>Crear Carpeta:</b> abre un despacho nuevo</li>'
  return `<ul>
    <li><b>Buscar Carpeta:</b> encuentra un despacho existente</li>
    <li><b>Buscar Revisiones:</b> consulta el historial de revisiones de documentos</li>
    ${create}
  </ul>`
}

function adminBody(systemUser: boolean) {
  const extra = systemUser
    ? '<li><b>También:</b> organizaciones, tipos de documento y direcciones permitidas</li>'
    : ''
  return `<ul>
    <li><b>Datos Agencia:</b> organización, agentes aduanales y checklist de documentos</li>
    <li><b>Contactos Aduana:</b> contactos para los envíos</li>
    ${extra}
  </ul>`
}

export function buildGuideSteps(systemUser: boolean): GuideStep[] {
  const steps: GuideStep[] = [
    {
      kind: 'welcome',
      route: '/',
      icon: '👋',
      title: 'Bienvenido a Carpeta Digital',
      body: '<p>Aquí gestionas tus carpetas de despacho y sus documentos, sin papeles ni planillas sueltas.</p><p>Te mostramos lo esencial en <b>2 minutos</b>.</p>',
    },
    {
      kind: 'step',
      route: '/',
      targets: ['[data-tour="activity"]'],
      where: 'Dashboard',
      icon: '📊',
      title: 'Tu actividad de un vistazo',
      body: `<ul>
        <li>Carpetas y documentos del período</li>
        <li>Total de carpetas a las que tienes acceso</li>
        <li>Clientes que ya tienen carpetas</li>
      </ul>`,
      tip: 'Cambia entre Semana, Mes, Año o Total para actualizar las cifras.',
    },
    {
      kind: 'step',
      route: '/',
      menu: 'carpetas',
      targets: ['[data-tour="carpetas"]', '[data-tour="carpetas-menu"]'],
      where: 'Dashboard',
      icon: '🗂️',
      title: 'Todo parte en “Carpetas”',
      body: carpetasBody(systemUser),
      side: 'bottom',
      align: 'end',
    },
    {
      kind: 'step',
      route: '/buscar',
      targets: ['[data-tour="search-filters"]'],
      where: 'Buscar carpeta',
      icon: '🔎',
      title: 'Encuentra cualquier despacho',
      body: '<p>Combina filtros: <b>despacho, cliente, agente, fechas, estado, operación, vía y firma</b>.</p>',
      tip: 'Los chips filtran al instante. Prueba “Abierta” o “Requiere Firma”.',
    },
    {
      kind: 'step',
      route: '/buscar',
      targets: ['[data-tour="search-results"]'],
      where: 'Buscar carpeta',
      icon: '📂',
      title: 'Abre una carpeta y trabaja en ella',
      body: `<p>Haz clic en una fila para:</p><ul>
        <li>Subir y clasificar documentos</li>
        <li>Completar los documentos requeridos</li>
        <li>Firmar y enviar a Aduana o por correo</li>
        <li>Revisar la bitácora de movimientos</li>
      </ul>`,
    },
    {
      kind: 'step',
      route: '/buscar-revisiones',
      targets: ['[data-tour="revision-filters"]'],
      where: 'Buscar revisiones',
      icon: '📝',
      title: 'Revisa qué pasó con cada documento',
      body: '<p>Aquí está el <b>historial de revisiones y novedades</b> de tus documentos, por carpeta. Filtra por <b>N° de despacho, resultado, novedades, tipo de documento y fechas</b>.</p>',
      tip: 'Elige tus filtros y pulsa “Buscar”. “Limpiar” los deja en cero.',
    },
    {
      kind: 'step',
      route: '/buscar-revisiones',
      targets: ['[data-tour="revision-results"]'],
      where: 'Buscar revisiones',
      icon: '🔍',
      title: 'Detecta lo que necesita atención',
      body: `<ul>
        <li>Las <b>novedades</b> aparecen en amarillo y los <b>rechazos</b> en rojo</li>
        <li><b>Acceder</b> abre el documento</li>
        <li><b>Observaciones</b> muestra los comentarios de la revisión</li>
      </ul>`,
      tip: 'Prueba: Resultado “Rechazados” para ver solo lo pendiente de corregir.',
    },
    {
      kind: 'step',
      route: '/nueva',
      skipForSystem: true,
      targets: ['[data-tour="new-form"]'],
      where: 'Nueva carpeta',
      icon: '✨',
      title: 'Crea una carpeta en minutos',
      body: '<p>Indica el <b>número de despacho, tipo de operación, vía, agente y cliente</b>. El resto se arma solo.</p>',
      tip: 'Si el cliente no existe, usa “Ingresar manualmente”.',
    },
    {
      kind: 'step',
      route: '/nueva',
      skipForSystem: true,
      targets: ['[data-tour="new-docs"]'],
      where: 'Nueva carpeta',
      icon: '📎',
      title: 'Documentos requeridos ya listos',
      body: '<p>Vienen precargados según la configuración de tu agencia. <b>Agrega o quita</b> los que necesites antes de crear la carpeta.</p>',
    },
    {
      kind: 'step',
      menu: 'admin',
      targets: ['[data-tour="admin"]', '[data-tour="admin-menu"]'],
      where: 'Administración',
      icon: '⚙️',
      title: 'Administración de tu agencia',
      body: adminBody(systemUser),
      tip: 'Esta sección es de configuración: lo que cambies aquí aplica a las carpetas nuevas.',
      side: 'bottom',
      align: 'end',
    },
    {
      kind: 'step',
      route: '/info-organizacional',
      targets: ['[data-tour="agency-main"]'],
      where: 'Datos Agencia',
      icon: '🏢',
      title: 'Tu organización y sus agentes',
      body: `<ul>
        <li>Revisa el <b>nombre, código e ID</b> de la organización</li>
        <li>Cada agente muestra su <b>código, RUT, flags (PIN y SLOT) y certificado digital</b></li>
        <li><b>Ver Carpetas</b> abre la búsqueda filtrada por ese agente</li>
        <li>Agrega otro con <b>Nuevo Agente</b></li>
      </ul>`,
      tip: 'Un agente “Sin Certificado” aún no puede firmar con certificado digital.',
    },
    {
      kind: 'step',
      route: '/info-organizacional',
      targets: ['[data-tour="agency-checklist"]'],
      where: 'Datos Agencia',
      icon: '✅',
      title: 'Define los documentos por defecto',
      body: '<p>Elige la <b>vía</b> (Marítima, Terrestre o Aérea) y ajusta los documentos requeridos de <b>Importación</b> y <b>Exportación</b>: busca para agregar, “Quitar” para sacar.</p>',
      tip: 'No olvides pulsar “Guardar checklist”. Estos documentos aparecen precargados al crear una carpeta.',
    },
    {
      kind: 'step',
      targets: ['[data-tour="session"]'],
      where: 'Datos Agencia',
      icon: '🙋',
      title: 'Ayuda y tu sesión',
      body: `<ul>
        <li><b>?</b> vuelve a abrir esta guía cuando quieras</li>
        <li><b>Tu nombre y ⎋</b> muestran tu usuario y cierran sesión</li>
      </ul>`,
      side: 'bottom',
      align: 'end',
    },
    {
      kind: 'end',
      route: '/',
      icon: '🎉',
      title: '¡Todo listo!',
      body: '<p>Ya conoces lo esencial. ¿Por dónde quieres partir?</p>',
    },
  ]

  return steps.filter((step) => !(step.skipForSystem && systemUser))
}

export function renderGuideCard(steps: GuideStep[], index: number, systemUser: boolean) {
  const step = steps[index]
  if (!step) return ''
  const numbered = steps.flatMap((item, itemIndex) => item.kind === 'step' ? [itemIndex] : [])
  const total = numbered.length
  const number = numbered.indexOf(index) + 1
  const progress = step.kind === 'welcome' ? 0 : step.kind === 'end' ? 100 : (number / total) * 100
  const kicker = step.kind === 'welcome'
    ? 'Introducción'
    : step.kind === 'end'
      ? 'Resumen'
      : `Paso ${number} de ${total} · ${step.where ?? ''}`
  const dots = numbered.map((itemIndex, dotIndex) => {
    const state = itemIndex === index ? 'on' : dotIndex < number - 1 ? 'dn' : ''
    return `<button type="button" class="cd-dot ${state}" data-act="jump" data-index="${itemIndex}" aria-label="Paso ${dotIndex + 1}"></button>`
  }).join('')
  const tip = step.tip ? `<div class="cd-tip">💡 ${step.tip}</div>` : ''
  const lastNumbered = number === total && step.kind === 'step'
  let foot = ''
  if (step.kind === 'welcome') {
    foot = `<label class="cd-check"><input data-act="remember" type="checkbox"> No volver a mostrar</label>
      <div class="cd-foot"><span></span><div class="cd-actions">
        <button type="button" class="cd-ghost" data-act="close">Ahora no</button>
        <button type="button" class="cd-primary" data-act="next">Comenzar →</button>
      </div></div>`
  } else if (step.kind === 'end') {
    const create = systemUser
      ? ''
      : '<button type="button" class="cd-choice cd-primary" data-act="dest" data-path="/nueva">Crear mi primera carpeta <span>→</span></button>'
    foot = `<div class="cd-choices">
        ${create}
        <button type="button" class="cd-choice" data-act="dest" data-path="/buscar">Buscar una carpeta existente <span>→</span></button>
        <button type="button" class="cd-choice" data-act="dest" data-path="/">Cerrar y explorar por mi cuenta</button>
      </div>
      <label class="cd-check"><input data-act="remember" type="checkbox"> No volver a mostrar</label>`
  } else {
    const back = number > 1 ? '<button type="button" data-act="prev">Atrás</button>' : ''
    foot = `<div class="cd-foot"><div class="cd-dots">${dots}</div><div class="cd-actions">
        ${back}
        <button type="button" class="cd-primary" data-act="next">${lastNumbered ? 'Finalizar' : 'Siguiente'}</button>
      </div></div>
      <div class="cd-keys">← → para navegar · Esc para salir</div>`
  }

  const bar = progress > 0
    ? `<div class="cd-prog"><i style="width:${progress}%"></i></div>`
    : ''

  return `${bar}<div class="cd-in">
      <div class="cd-top"><span class="cd-kicker">${kicker}</span><button type="button" class="cd-x" data-act="close" title="Cerrar">✕</button></div>
      <div class="cd-icon">${step.icon}</div>
      <h3>${step.title}</h3>
      ${step.body}
      ${tip}
      ${foot}
    </div>`
}

export function bindGuideCard(root: HTMLElement) {
  root.querySelectorAll<HTMLButtonElement>('button[data-act]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault()
      event.stopPropagation()
      const save = !!root.querySelector<HTMLInputElement>('input[data-act="remember"]')?.checked
      const act = button.dataset.act
      if (act === 'next') actions?.next()
      else if (act === 'prev') actions?.prev()
      else if (act === 'close') actions?.close(save)
      else if (act === 'jump') actions?.jump(Number(button.dataset.index))
      else if (act === 'dest') actions?.dest(button.dataset.path || '/', save)
    })
  })
}
