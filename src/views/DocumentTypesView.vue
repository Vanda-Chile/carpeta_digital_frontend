<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import AppHeader from '../components/AppHeader.vue'
import { api, type ApiDocumentType } from '../api'

interface Draft {
  tipo_cde: string
  descripcion_cde: string
}

const types = ref<ApiDocumentType[]>([])
const cdeTypes = ref<string[]>([])
const drafts = ref<Record<number, Draft>>({})
const query = ref('')
const loading = ref(true)
const savingId = ref<number | null>(null)
const errorMsg = ref<string | null>(null)
const successMsg = ref<string | null>(null)

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return types.value
  return types.value.filter(tipo => {
    const official = drafts.value[tipo.id]?.tipo_cde ?? ''
    return tipo.nombre.toLowerCase().includes(q) || official.toLowerCase().includes(q)
  })
})

function draftFor(tipo: ApiDocumentType): Draft {
  return drafts.value[tipo.id] ?? {
    tipo_cde: tipo.tipo_cde ?? '',
    descripcion_cde: tipo.descripcion_cde ?? '',
  }
}

function dirty(tipo: ApiDocumentType): boolean {
  const draft = draftFor(tipo)
  return draft.tipo_cde !== (tipo.tipo_cde ?? '')
    || draft.descripcion_cde !== (tipo.descripcion_cde ?? '')
}

async function load() {
  loading.value = true
  errorMsg.value = null
  try {
    const [rows, official] = await Promise.all([
      api.documentTypes.listAll(),
      api.documentTypes.cdeTypes(),
    ])
    types.value = rows
    cdeTypes.value = official
    drafts.value = Object.fromEntries(rows.map(tipo => [tipo.id, {
      tipo_cde: tipo.tipo_cde ?? '',
      descripcion_cde: tipo.descripcion_cde ?? '',
    }]))
  } catch (err: unknown) {
    errorMsg.value = err instanceof Error ? err.message : 'No se pudieron cargar los tipos.'
  } finally {
    loading.value = false
  }
}

async function save(tipo: ApiDocumentType) {
  const draft = draftFor(tipo)
  savingId.value = tipo.id
  errorMsg.value = null
  successMsg.value = null
  try {
    const saved = await api.documentTypes.update(tipo.id, {
      tipo_cde: draft.tipo_cde,
      descripcion_cde: draft.descripcion_cde,
    })
    types.value = types.value.map(row => row.id === saved.id ? saved : row)
    drafts.value = {
      ...drafts.value,
      [saved.id]: {
        tipo_cde: saved.tipo_cde ?? '',
        descripcion_cde: saved.descripcion_cde ?? '',
      },
    }
    successMsg.value = `Se guardó la homologación de "${saved.nombre}".`
  } catch (err: unknown) {
    errorMsg.value = err instanceof Error ? err.message : 'No se pudo guardar el tipo.'
  } finally {
    savingId.value = null
  }
}

onMounted(load)
</script>

<template>
  <div class="min-h-screen bg-slate-50 flex flex-col font-sans antialiased text-slate-800">
    <AppHeader />
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div class="mb-6">
        <h1 class="text-2xl font-black text-slate-900 tracking-tight">Tipos de documento</h1>
        <p class="text-xs text-slate-500 mt-1">
          El tipo CDE es el valor del esquema que se escribe en CARPETA.xml. La descripción solo se agrega cuando se completa.
        </p>
      </div>

      <div v-if="errorMsg" class="mb-4 p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-2xl">
        {{ errorMsg }}
      </div>
      <div v-if="successMsg" class="mb-4 p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-2xl">
        {{ successMsg }}
      </div>

      <div v-if="loading" class="flex justify-center py-24">
        <svg class="animate-spin w-6 h-6 text-indigo-600" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
        </svg>
      </div>

      <div v-else class="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
        <input
          v-model="query"
          type="search"
          placeholder="Buscar tipo…"
          class="w-full max-w-md rounded-xl border border-slate-200 px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <div class="overflow-x-auto border border-slate-100 rounded-2xl">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                <th class="py-3 px-4">Nombre</th>
                <th class="py-3 px-4">Tipo CDE</th>
                <th class="py-3 px-4">Descripción CDE</th>
                <th class="py-3 px-4"></th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-xs">
              <tr v-for="tipo in filtered" :key="tipo.id" class="align-top">
                <td class="py-3 px-4 font-semibold text-slate-900">{{ tipo.nombre }}</td>
                <td class="py-3 px-4">
                  <select
                    v-model="drafts[tipo.id].tipo_cde"
                    class="w-full min-w-64 rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                  >
                    <option value="">Sin homologar</option>
                    <option v-for="name in cdeTypes" :key="name" :value="name">{{ name }}</option>
                  </select>
                </td>
                <td class="py-3 px-4">
                  <input
                    v-model="drafts[tipo.id].descripcion_cde"
                    type="text"
                    maxlength="1000"
                    placeholder="Solo si corresponde"
                    class="w-full min-w-52 rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                  />
                </td>
                <td class="py-3 px-4 text-right">
                  <button
                    class="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold disabled:opacity-40"
                    :disabled="!dirty(tipo) || savingId === tipo.id"
                    @click="save(tipo)"
                  >
                    {{ savingId === tipo.id ? 'Guardando…' : 'Guardar' }}
                  </button>
                </td>
              </tr>
              <tr v-if="filtered.length === 0">
                <td colspan="4" class="py-8 text-center text-slate-400">Sin resultados.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </main>
  </div>
</template>
