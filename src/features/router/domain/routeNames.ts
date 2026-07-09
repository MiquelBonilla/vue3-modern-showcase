export const routeNames = {
  home: 'home',
  login: 'login',
  postDetail: 'post-detail',
} as const

export type AppRouteName = (typeof routeNames)[keyof typeof routeNames]
