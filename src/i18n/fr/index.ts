// French UI strings. Every user-visible text goes through i18next keys defined in these files;
// they are merged into one namespace, so a key reads the same as before the split (t('hint.…')).
import { campaign } from './campaign'
import { common } from './common'
import { editor } from './editor'
import { hint } from './hint'
import { palette } from './palette'

export const fr = { ...common, campaign, hint, editor, ...palette } as const
