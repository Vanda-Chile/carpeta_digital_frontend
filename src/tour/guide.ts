import type { ITourStep } from '@globalhive/vuejs-tour'

export const GUIDE_NAME = 'guide'
export const GUIDE_TOOLTIP_ID = 'vjt-guide-vjt-tooltip'
export const CLOSE_MENUS_EVENT = 'cd-close-menus'

const STORAGE_KEY = `vjt-${GUIDE_NAME}`

type GuideStarter = (force: boolean) => void

let starter: GuideStarter | null = null

export function registerGuideStarter(fn: GuideStarter | null) {
  starter = fn
}

export function isGuideCompleted() {
  return localStorage.getItem(STORAGE_KEY) === 'true'
}

export function openAppGuide() {
  const tooltip = document.getElementById(GUIDE_TOOLTIP_ID)
  if (tooltip?.getAttribute('data-hidden') === 'false') return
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

function tip(title: string, paragraphs: string[]) {
  const body = paragraphs.map((text) => `<p>${text}</p>`).join('')
  return `<p class="cd-tour-title">${title}</p><div class="cd-tour-body">${body}</div>`
}

function step(
  options: Omit<ITourStep, 'onBefore'>,
  run?: () => Promise<void>,
): ITourStep {
  return {
    ...options,
    onBefore: async () => {
      window.dispatchEvent(new Event(CLOSE_MENUS_EVENT))
      await run?.()
    },
  }
}

export function buildGuideSteps(
  systemUser: boolean,
  go: (path: string, selector: string) => Promise<void>,
): ITourStep[] {
  const steps: ITourStep[] = [
    step(
      {
        target: '[data-tour="dashboard"]',
        placement: 'bottom',
        content: tip('Panel', [
          'Acá ves el movimiento de carpetas y documentos de tu organización.',
        ]),
      },
      () => go('/', '[data-tour="dashboard"]'),
    ),
    step({
      target: '[data-tour="period"]',
      placement: 'bottom',
      content: tip('Período', [
        'Cambiá entre semana, mes, año o el total para actualizar los números.',
      ]),
    }),
    step({
      target: '[data-tour="stats"]',
      placement: 'top',
      content: tip('Resumen', [
        'Carpetas y documentos del período, el total al que tenés acceso y los clientes con carpetas.',
      ]),
    }),
    step({
      target: '[data-tour="carpetas"]',
      placement: 'bottom',
      noScroll: true,
      content: tip('Carpetas', [
        systemUser
          ? 'Desde acá buscás un despacho y revisás documentos pendientes.'
          : 'Desde acá buscás un despacho, revisás documentos pendientes y creás una carpeta nueva.',
      ]),
    }),
    step(
      {
        target: '[data-tour="search"]',
        placement: 'bottom',
        content: tip('Buscar carpeta', [
          'Filtrá por despacho, cliente, agente, fechas, estado, operación, vía y firma.',
          'Abrí una carpeta para subir y clasificar documentos, completar los requeridos, firmarla, enviarla a Aduana o por mail, y consultar la bitácora.',
        ]),
      },
      () => go('/buscar', '[data-tour="search"]'),
    ),
  ]

  if (!systemUser) {
    steps.push(
      step(
        {
          target: '[data-tour="new-folder"]',
          placement: 'bottom',
          content: tip('Nueva carpeta', [
            'Indicá el despacho, si es importación o exportación, la vía, el agente y el cliente.',
            'Los documentos requeridos salen de la configuración de la agencia y los podés ajustar antes de crear.',
          ]),
        },
        () => go('/nueva', '[data-tour="new-folder"]'),
      ),
    )
  }

  steps.push(
    step({
      target: '[data-tour="admin"]',
      placement: 'bottom',
      noScroll: true,
      content: tip('Administración', [
        systemUser
          ? 'Datos de la agencia y contactos de Aduana. También administrás organizaciones, tipos de documento y direcciones permitidas.'
          : 'Datos de la agencia y contactos de Aduana para los envíos.',
      ]),
    }),
    step({
      target: '[data-tour="account"]',
      placement: 'bottom',
      noScroll: true,
      content: tip('Sesión', [
        'Acá ves tu usuario. El ícono de la puerta cierra la sesión.',
      ]),
    }),
    step({
      target: '[data-tour="help"]',
      placement: 'bottom',
      noScroll: true,
      content: tip('Guía', [
        'Volvé a abrir esta explicación desde acá cuando la necesites.',
      ]),
    }),
  )

  return steps
}
