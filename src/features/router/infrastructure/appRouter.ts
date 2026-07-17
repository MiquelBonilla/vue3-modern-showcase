import { createRouter, createWebHistory } from 'vue-router'
import type { RouterHistory, RouteRecordRaw } from 'vue-router'
import { recoverAuthSession } from '../../auth/application/manageAuthSession'
import { routeNames } from '../domain/routeNames'
import LoginView from '../../auth/ui/LoginView.vue'
import HomeView from '../../posts/ui/HomeView.vue'
import PostDetailView from '../../posts/ui/PostDetailView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    publicOnly?: boolean
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: routeNames.home,
    component: HomeView,
    meta: {
      requiresAuth: true,
    },
  },
  {
    path: '/login',
    name: routeNames.login,
    component: LoginView,
    meta: {
      publicOnly: true,
    },
  },
  {
    path: '/posts/:postId',
    name: routeNames.postDetail,
    component: PostDetailView,
    meta: {
      requiresAuth: true,
    },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: () => {
      return recoverAuthSession()
        ? { name: routeNames.home }
        : { name: routeNames.login }
    },
  },
]

export function createAppRouter(history: RouterHistory) {
  const router = createRouter({ history, routes })

  router.beforeEach((to) => {
    const session = recoverAuthSession()

    if (to.meta.requiresAuth && !session) {
      return {
        name: routeNames.login,
      }
    }

    if (to.meta.publicOnly && session) {
      return {
        name: routeNames.home,
      }
    }

    return true
  })

  return router
}

export const appRouter = createAppRouter(createWebHistory())
