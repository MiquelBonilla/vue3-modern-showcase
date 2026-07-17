import {
  createApp,
  h,
  nextTick,
  reactive,
  type Component,
  type Plugin,
} from 'vue'

interface MountOptions {
  props?: Record<string, unknown>
  plugins?: Plugin[]
}

export async function mountComponent(
  component: Component,
  options: MountOptions = {},
) {
  const props = reactive(options.props ?? {})
  const container = document.createElement('div')
  document.body.append(container)
  const app = createApp({ render: () => h(component, props) })
  options.plugins?.forEach((plugin) => app.use(plugin))
  app.mount(container)
  await nextTick()

  return {
    container,
    props,
    async update(nextProps: Record<string, unknown>) {
      Object.assign(props, nextProps)
      await nextTick()
    },
    unmount() {
      app.unmount()
      container.remove()
    },
  }
}

export async function flushPromises() {
  for (let cycle = 0; cycle < 5; cycle += 1) {
    await Promise.resolve()
    await nextTick()
  }
}
