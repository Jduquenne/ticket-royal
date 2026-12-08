import 'i18next'
import type { defaultNS, resources } from './index'

// Typed keys: t('app.title') is checked at compile time.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS
    resources: (typeof resources)['fr']
  }
}
