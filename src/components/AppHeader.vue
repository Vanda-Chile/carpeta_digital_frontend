<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/authStore'
import { CLOSE_MENUS_EVENT, OPEN_ADMIN_EVENT, OPEN_CARPETAS_EVENT, openAppGuide } from '../tour/guide'
import AppIcon from './AppIcon.vue'

defineProps<{
  /** Shows the back-chevron button (FolderView) */
  showBack?: boolean
  /** Current folder ID displayed as subtitle (FolderView) */
  subtitle?: string
  /** Secondary subtitle — e.g. client name */
  subtitle2?: string
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'upload'): void
}>()

const router = useRouter()
const auth = useAuthStore()

const menuOpen = ref(false)
const adminMenuOpen = ref(false)

function closeMenu() {
  //console.log(auth.userInfo)
  menuOpen.value = false
}

function closeAdminMenu() {
  adminMenuOpen.value = false
}

function goTo(path: string) {
  closeMenu()
  closeAdminMenu()
  router.push(path)
}

function logout() {
  closeMenu()
  closeAdminMenu()
  auth.logout()
  router.push('/login')
}

function closeMenus() {
  closeMenu()
  closeAdminMenu()
}

function openCarpetasMenu() {
  adminMenuOpen.value = false
  menuOpen.value = true
}

function openAdminMenu() {
  menuOpen.value = false
  adminMenuOpen.value = true
}

onMounted(() => {
  window.addEventListener(CLOSE_MENUS_EVENT, closeMenus)
  window.addEventListener(OPEN_CARPETAS_EVENT, openCarpetasMenu)
  window.addEventListener(OPEN_ADMIN_EVENT, openAdminMenu)
})
onBeforeUnmount(() => {
  window.removeEventListener(CLOSE_MENUS_EVENT, closeMenus)
  window.removeEventListener(OPEN_CARPETAS_EVENT, openCarpetasMenu)
  window.removeEventListener(OPEN_ADMIN_EVENT, openAdminMenu)
})
</script>

<template>
  <!-- Backdrop – closes dropdown on outside click -->
  <Teleport to="body">
    <div
      v-if="menuOpen"
      class="fixed inset-0 z-40"
      aria-hidden="true"
      @click="closeMenu"
    />
    <div
      v-if="adminMenuOpen"
      class="fixed inset-0 z-40"
      aria-hidden="true"
      @click="closeAdminMenu"
    />
  </Teleport>

  <header class="bg-white border-b border-gray-200 sticky top-0 z-50">
    <div class="max-w-7xl mx-auto px-2 sm:px-4 h-14 flex items-center gap-1 sm:gap-3">

      <!-- Back button -->
      <button
        v-if="showBack"
        class="shrink-0 text-gray-400 hover:text-gray-700 transition focus:outline-none"
        aria-label="Volver"
        @click="emit('back')"
      >
        <AppIcon name="chevron-left" class="text-lg" />
      </button>

      <!-- Logo + App name -->
      <div class="flex items-center gap-2 shrink-0">
        <div class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-600">
          <AppIcon name="folder" class="text-sm text-white" />
        </div>
        <span class="text-sm font-bold text-gray-900 hidden sm:block">Carpeta Digital</span>
      </div>

      <!-- Folder subtitle (FolderView) -->
      <div v-if="subtitle" class="flex items-center gap-1.5 flex-1 min-w-0">
        <AppIcon name="folder" class="text-base text-indigo-400" />
        <div class="min-w-0">
          <h1 class="text-sm font-semibold text-gray-900 truncate" :title="subtitle">
            {{ subtitle }}
          </h1>
          <p v-if="subtitle2" class="text-xs text-gray-500 truncate" :title="subtitle2">
            {{ subtitle2 }}
          </p>
        </div>
      </div>
      <div v-else class="flex-1" />

      <!-- ── Carpetas dropdown ── -->
      <div class="relative z-50">
        <button
          data-tour="carpetas"
          class="flex items-center gap-1 rounded-lg px-2 sm:px-3 py-1.5 text-sm font-medium text-gray-700
                 hover:bg-gray-100 transition focus:outline-none focus:ring-2 focus:ring-indigo-400"
          :aria-expanded="menuOpen"
          aria-haspopup="true"
          @click="menuOpen = !menuOpen; closeAdminMenu()"
        >
          Carpetas
          <AppIcon
            name="chevron-down"
            class="text-base text-gray-400 transition-transform"
            :class="menuOpen ? 'rotate-180' : ''"
          />
        </button>

        <!-- Dropdown panel -->
        <transition
          enter-active-class="transition ease-out duration-100"
          enter-from-class="opacity-0 scale-95"
          enter-to-class="opacity-100 scale-100"
          leave-active-class="transition ease-in duration-75"
          leave-from-class="opacity-100 scale-100"
          leave-to-class="opacity-0 scale-95"
        >
          <div
            v-if="menuOpen"
            data-tour="carpetas-menu"
            class="absolute right-0 mt-1 w-48 bg-white rounded-xl shadow-lg border border-gray-100
                   py-1 origin-top-right"
            role="menu"
          >
            <!-- Buscar Carpeta -->
            <button
              class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700
                     hover:bg-gray-50 transition text-left"
              role="menuitem"
              @click="goTo('/buscar')"
            >
              <AppIcon name="search" class="text-base text-indigo-400" />
              Buscar Carpeta
            </button>

            <!-- Buscar Revisiones -->
            <button
              class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700
                     hover:bg-gray-50 transition text-left"
              role="menuitem"
              @click="goTo('/buscar-revisiones')"
            >
              <AppIcon name="file-edit" class="text-base text-indigo-400" />
              Buscar Revisiones
            </button>

            <!-- Crear Carpeta -->
            <button
              v-if="!auth.systemFlag"
              class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700
                     hover:bg-gray-50 transition text-left"
              role="menuitem"
              @click="goTo('/nueva')"
            >
              <AppIcon name="folder-plus" class="text-base text-indigo-400" />
              Crear Carpeta
            </button>

            <!-- Subir Archivo 
            <button
              class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700
                     hover:bg-gray-50 transition text-left"
              role="menuitem"
              @click="() => { closeMenu(); emit('upload') }"
            >
              <svg class="w-4 h-4 text-indigo-400 shrink-0" fill="none" stroke="currentColor"
                stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round"
                  d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0
                     0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
              </svg>
              Subir Archivo
            </button>-->
          </div>
        </transition>
      </div>
      <!-- ── Admin dropdown ── -->
      <div class="relative z-50">
        <button
          data-tour="admin"
          class="flex items-center gap-1 rounded-lg px-2 sm:px-3 py-1.5 text-sm font-medium text-gray-700
                 hover:bg-gray-100 transition focus:outline-none focus:ring-2 focus:ring-indigo-400"
          :aria-expanded="adminMenuOpen"
          aria-haspopup="true"
          @click="adminMenuOpen = !adminMenuOpen; closeMenu()"
        >
          Administracion
          <AppIcon
            name="chevron-down"
            class="text-base text-gray-400 transition-transform"
            :class="adminMenuOpen ? 'rotate-180' : ''"
          />
        </button>

        <!-- Dropdown panel -->
        <transition
          enter-active-class="transition ease-out duration-100"
          enter-from-class="opacity-0 scale-95"
          enter-to-class="opacity-100 scale-100"
          leave-active-class="transition ease-in duration-75"
          leave-from-class="opacity-100 scale-100"
          leave-to-class="opacity-0 scale-95"
        ><div
            v-if="adminMenuOpen"
            data-tour="admin-menu"
            class="absolute right-0 mt-1 w-56 bg-white rounded-xl shadow-lg border border-gray-100
                   py-1 origin-top-right"
            role="menu"
          >
          <!-- Info Organizacional -->
            <button
              class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700
                     hover:bg-gray-50 transition text-left"
              role="menuitem"
              @click="goTo('/info-organizacional')"
            >
              <AppIcon name="building" class="text-base text-indigo-400" />
              Datos Agencia
            </button>
            <!-- Contactos Aduana -->
            <button
              class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700
                     hover:bg-gray-50 transition text-left"
              role="menuitem"
              @click="goTo('/contacts')"
            >
              <AppIcon name="address-book" class="text-base text-indigo-400" />
              Contactos Aduana
            </button>
            <button
              v-if="auth.systemFlag"
              class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-indigo-700 font-medium
                     hover:bg-indigo-50 transition text-left border-t border-gray-100"
              role="menuitem"
              @click="goTo('/direcciones-permitidas')"
            >
              <AppIcon name="shield" class="text-base text-indigo-500" />
              Direcciones permitidas
            </button>
            <button
              v-if="auth.systemFlag"
              class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-indigo-700 font-medium
                     hover:bg-indigo-50 transition text-left"
              role="menuitem"
              @click="goTo('/tipos-documento')"
            >
              <AppIcon name="file" class="text-base text-indigo-500" />
              Tipos de documento
            </button>
            <!-- Organizaciones (System Users Only) -->
            <button
              v-if="auth.systemFlag"
              class="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-indigo-700 font-medium
                     hover:bg-indigo-50 transition text-left border-t border-gray-100"
              role="menuitem"
              @click="goTo('/organizaciones')"
            >
              <AppIcon name="sitemap" class="text-base text-indigo-500" />
              Organizaciones
            </button>
          </div>
        </transition>
      </div>

      <div data-tour="session" class="flex items-center gap-1 sm:gap-3 shrink-0">
      <button
        type="button"
        data-tour="help"
        class="shrink-0 rounded-lg p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 transition focus:outline-none focus:ring-2 focus:ring-indigo-400"
        aria-label="Abrir la guía de uso"
        title="Guía de uso"
        @click="openAppGuide"
      >
        <AppIcon name="question-circle" class="text-base" />
      </button>

      <div data-tour="account" class="flex items-center gap-3 shrink-0">
        <!-- Username -->
        <div class="hidden sm:flex items-center gap-1.5 text-xs text-gray-500">
          <AppIcon name="user" class="text-base text-gray-400" />
          <span>{{ auth.username }}</span>
        </div>

        <!-- Logout -->
        <button
          class="shrink-0 text-gray-400 hover:text-gray-700 transition focus:outline-none"
          aria-label="Cerrar sesión"
          @click="logout"
        >
          <AppIcon name="sign-out" class="text-base" />
        </button>
      </div>
      </div>

    </div>
  </header>
</template>
