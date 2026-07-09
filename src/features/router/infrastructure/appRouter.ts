import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { recoverAuthSession } from '../../auth/application/manageAuthSession'
import { routeNames } from '../domain/routeNames'
import HomeView from '../ui/views/HomeView.vue'
import LoginView from '../ui/views/LoginView.vue'
import PostDetailView from '../ui/views/PostDetailView.vue'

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

export const appRouter = createRouter({
  history: createWebHistory(),
  routes,
})

appRouter.beforeEach((to) => {
  const session = recoverAuthSession()

  if (to.meta.requiresAuth && !session) {
    return {
      name: routeNames.login,
      query: {
        redirect: to.fullPath,
      },
    }
  }

  if (to.meta.publicOnly && session) {
    return {
      name: routeNames.home,
    }
  }

  return true
})
