import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import FolderView from '../views/FolderView.vue'
import DocumentView from '../views/DocumentView.vue'
import ClassifyDocumentView from '../views/ClassifyDocumentView.vue'
import LoginView from '../views/LoginView.vue'
import SearchView from '../views/SearchView.vue'
import NuevaCarpetaView from '../views/NuevaCarpetaView.vue'
import ContactsView from '../views/ContactsView.vue'
import AllowlistView from '../views/AllowlistView.vue'
import RevisionsView from '../views/RevisionsView.vue'
import OrganizationsView from '../views/OrganizationsView.vue'
import AgencyInfoView from '../views/AgencyInfoView.vue'
import DocumentTypesView from '../views/DocumentTypesView.vue'
import { useAuthStore } from '../stores/authStore'

const router = createRouter({
    history: createWebHistory(),
    routes: [
        { path: '/login', component: LoginView, meta: { public: true } },
        { path: '/', component: HomeView },
        { path: '/folder/:id', component: FolderView },
        { path: '/folder/:id/document/:docId', component: DocumentView },
        { path: '/folder/:id/document/:docId/classify', component: ClassifyDocumentView },
        { path: '/folder/:id/classify/:docId', redirect: to => `/folder/${to.params.id}/document/${to.params.docId}/classify` },
        { path: '/buscar', component: SearchView },
        { path: '/buscar-revisiones', component: RevisionsView },
        { path: '/nueva', component: NuevaCarpetaView },
        { path: '/contacts', component: ContactsView },
        { path: '/info-organizacional', component: AgencyInfoView },
        { path: '/organizaciones', component: OrganizationsView, meta: { requiresSystemFlag: true } },
        { path: '/tipos-documento', component: DocumentTypesView, meta: { requiresSystemFlag: true } },
        { path: '/direcciones-permitidas', component: AllowlistView, meta: { requiresSystemFlag: true } },
    ],
})

router.beforeEach((to) => {
    const auth = useAuthStore()
    if (!to.meta.public && !auth.isAuthenticated) {
        return '/login'
    }
    if (to.path === '/login' && auth.isAuthenticated) {
        return '/'
    }
    if (to.meta.requiresSystemFlag && !auth.systemFlag) {
        return '/'
    }
    if (auth.systemFlag && (to.path === '/nueva' || to.path.includes('/classify'))) {
        return '/'
    }
})

export default router
