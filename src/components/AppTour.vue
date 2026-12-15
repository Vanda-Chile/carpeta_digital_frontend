<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { VTour } from '@globalhive/vuejs-tour'
import type { ITourStep, VTourExposedMethods } from '@globalhive/vuejs-tour'
import { useAuthStore } from '../stores/authStore'
import {
  GUIDE_NAME,
  buildGuideSteps,
  isGuideCompleted,
  registerGuideStarter,
  waitForElement,
} from '../tour/guide'

const auth = useAuthStore()
const router = useRouter()
const tour = ref<VTourExposedMethods | null>(null)
const steps = ref<ITourStep[]>([])

const labels = {
  next: 'Siguiente',
  back: 'Atrás',
  done: 'Listo',
  skip: 'Omitir',
}

let origin: string | null = null
let autoStarted = false
let preparingAutoStart = false

async function go(path: string, selector: string) {
  if (router.currentRoute.value.path !== path) {
    await router.replace(path)
  }
  await nextTick()
  await waitForElement(selector)
}

async function openGuide(force: boolean) {
  await router.isReady()
  if (!auth.isAuthenticated || router.currentRoute.value.path === '/login') return
  if (!force && isGuideCompleted()) return
  origin = router.currentRoute.value.fullPath
  steps.value = buildGuideSteps(auth.systemFlag, go)
  await nextTick()
  if (force) tour.value?.resetTour(true)
  else tour.value?.startTour()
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

function onTourEnd() {
  const back = origin
  origin = null
  if (back && router.currentRoute.value.fullPath !== back) {
    void router.replace(back)
  }
}

registerGuideStarter((force) => {
  void openGuide(force)
})

onMounted(maybeAutoStart)

watch(() => auth.isAuthenticated, (ok) => {
  if (!ok) {
    origin = null
    autoStarted = false
    tour.value?.stopTour()
    return
  }
  maybeAutoStart()
})

watch(() => router.currentRoute.value.path, () => {
  maybeAutoStart()
})

onBeforeUnmount(() => {
  registerGuideStarter(null)
})
</script>

<template>
  <VTour
    ref="tour"
    :name="GUIDE_NAME"
    :steps="steps"
    backdrop
    highlight
    save-to-local-storage="end"
    :start-delay="400"
    :margin="12"
    aria-label="Guía de Carpeta Digital"
    :enable-a11y="true"
    :button-labels="labels"
    @on-tour-end="onTourEnd"
  >
    <template #content="{ currentStepIndex, currentStepData }">
      <div id="vjt-guide-vjt-tooltip-content">
        <p class="cd-tour-progress">{{ currentStepIndex + 1 }} de {{ steps.length }}</p>
        <div v-html="currentStepData?.content ?? ''" />
      </div>
    </template>
  </VTour>
</template>
