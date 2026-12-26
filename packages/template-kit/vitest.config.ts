/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config'

// Astro's Vite config compiles the kit's `.astro` components for the
// container API tests. `virtual:backgold/options` is the module
// @backgold/astro's integration serves in a site; its components import it.
const OPTIONS_MODULE = 'virtual:backgold/options'

export default getViteConfig(
  {
    plugins: [
      {
        name: 'backgold:options',
        resolveId: (id: string) => (id === OPTIONS_MODULE ? `\0${OPTIONS_MODULE}` : undefined),
        load: (id: string) => (id === `\0${OPTIONS_MODULE}` ? 'export default {}' : undefined),
      },
    ],
    test: {
      include: ['test/**/*.test.ts'],
      environment: 'node',
    },
  },
  { logLevel: 'error' },
)
