<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { driver, type Driver, type PopoverDOM } from 'driver.js'
import { useAuthStore } from '../stores/authStore'
import {
  CLOSE_MENUS_EVENT,
  OPEN_ADMIN_EVENT,
  OPEN_CARPETAS_EVENT,
  bindGuideCard,
  buildGuideSteps,
  clearTourProxy,
  focusTarget,
  isGuideCompleted,
  rememberGuide,
  registerGuideStarter,
  renderGuideCard,
  setGuideActions,
  waitForElement,
  type GuideStep,
} from '../tour/guide'

const auth = useAuthStore()
const router = useRouter()

let tour: Driver | null = null
let steps: GuideStep[] = []
let systemUser = false
let active = false
let moving = false
let autoStarted = false
let preparingAutoStart = false

async function prepare(step: GuideStep) {
  if (step.route && router.currentRoute.value.path !== step.route) {
    await router.replace(step.route)
  }
  await nextTick()
  window.dispatchEvent(new Event(CLOSE_MENUS_EVENT))
  if (step.menu === 'carpetas') window.dispatchEvent(new Event(OPEN_CARPETAS_EVENT))
  if (step.menu === 'admin') window.dispatchEvent(new Event(OPEN_ADMIN_EVENT))
  await nextTick()
  if (!step.targets?.length) {
    clearTourProxy()
    return
  }
  await waitForElement(step.targets[0], step.route === '/info-organizacional' ? 8000 : 4000)
  if (step.targets[1]) await waitForElement(step.targets[1], 1500)
}

function paint(popover: PopoverDOM, index: number) {
  const step = steps[index]
  popover.arrow.style.display = step?.targets?.length ? '' : 'none'
  popover.description.innerHTML = renderGuideCard(steps, index, systemUser)
  bindGuideCard(popover.description)
}

function ensureTour() {
  if (tour) return tour
  tour = driver({
    animate: true,
    smoothScroll: true,
    allowClose: false,
    allowKeyboardControl: false,
    overlayClickBehavior: 'none',
    overlayColor: '#0f1030',
    overlayOpacity: 0.58,
    stagePadding: 8,
    stageRadius: 16,
    popoverOffset: 14,
    popoverClass: 'cd-driver',
    showButtons: [],
    showProgress: false,
    disableActiveInteraction: true,
    onPopoverRender: (popover, opts) => {
      paint(popover, opts.state.activeIndex ?? 0)
    },
    steps: steps.map((step) => ({
      element: step.targets?.length
        ? () => focusTarget(step.targets ?? []) ?? document.body
        : undefined,
      disableActiveInteraction: true,
      scrollIntoView: step.targets?.length === 1 ? { block: 'center' } : false,
      popover: {
        title: '',
        description: ' ',
        side: step.side ?? 'bottom',
        align: step.align ?? 'center',
        showButtons: [],
        showProgress: false,
      },
    })),
    onDestroyed: () => {
      active = false
      clearTourProxy()
      window.dispatchEvent(new Event(CLOSE_MENUS_EVENT))
      window.removeEventListener('keydown', onKey)
    },
  })
  return tour
}

async function goTo(index: number) {
  if (moving || index < 0 || index >= steps.length) return
  moving = true
  try {
    const step = steps[index]
    if (!step) return
    await prepare(step)
    const instance = ensureTour()
    if (!active) {
      active = true
      window.addEventListener('keydown', onKey)
      instance.drive(index)
    } else {
      instance.moveTo(index)
    }
  } finally {
    moving = false
  }
}

function exit(path: string, save: boolean) {
  if (save) rememberGuide()
  clearTourProxy()
  window.dispatchEvent(new Event(CLOSE_MENUS_EVENT))
  tour?.destroy()
  active = false
  if (router.currentRoute.value.path !== path) void router.replace(path)
}

function onKey(event: KeyboardEvent) {
  if (!tour?.isActive()) return
  const index = tour.getActiveIndex() ?? 0
  const step = steps[index]
  if (!step) return
  if (event.key === 'Escape') {
    event.preventDefault()
    exit('/', false)
    return
  }
  const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLButtonElement
  if ((event.key === 'ArrowRight' || (event.key === 'Enter' && !typing)) && step.kind !== 'end') {
    event.preventDefault()
    void goTo(index + 1)
  } else if (event.key === 'ArrowLeft' && index > 1) {
    event.preventDefault()
    void goTo(index - 1)
  }
}

async function openGuide(force: boolean) {
  await router.isReady()
  if (!auth.isAuthenticated || router.currentRoute.value.path === '/login') return
  if (!force && isGuideCompleted()) return
  if (tour?.isActive()) tour.destroy()
  systemUser = auth.systemFlag
  steps = buildGuideSteps(systemUser)
  tour = null
  setGuideActions({
    next: () => {
      const index = tour?.getActiveIndex() ?? 0
      void goTo(index + 1)
    },
    prev: () => {
      const index = tour?.getActiveIndex() ?? 0
      void goTo(index - 1)
    },
    close: (save) => exit('/', save),
    jump: (index) => { void goTo(index) },
    dest: (path, save) => exit(path, save),
  })
  await goTo(0)
}

function maybeAutoStart() {
  if (autoStarted || preparingAutoStart || !auth.isAuthenticated) return
  preparingAutoStart = true
  void router.isReady().then(() => {
    preparingAutoStart = false
    if (autoStarted || !auth.isAuthenticated) return
    if (router.currentRoute.value.path === '/login') return
    autoStarted = true
    if (isGuideCompleted()) return
    void openGuide(false)
  })
}

registerGuideStarter((force) => {
  void openGuide(force)
})

onMounted(maybeAutoStart)

watch(() => auth.isAuthenticated, (ok) => {
  if (!ok) {
    autoStarted = false
    tour?.destroy()
    return
  }
  maybeAutoStart()
})

watch(() => router.currentRoute.value.path, () => {
  maybeAutoStart()
})

onBeforeUnmount(() => {
  registerGuideStarter(null)
  setGuideActions(null)
  window.removeEventListener('keydown', onKey)
  tour?.destroy()
})
</script>

<template></template>
