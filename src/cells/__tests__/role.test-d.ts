import { expectTypeOf, it } from 'vitest'
import type { HostRole } from '@/tokens/tokens'
import type { Role } from '../api'

it('has the theme roles that the tokens know', () => {
  expectTypeOf<Role>().toEqualTypeOf<HostRole>()
})
