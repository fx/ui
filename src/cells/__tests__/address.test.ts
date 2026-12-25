// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { addressOf } from '../address'

describe('addressOf', () => {
  it.each([
    ['https://example.com', 'https://example.com/'],
    ['HTTPS://Example.COM/A', 'https://example.com/A'],
    ['http://localhost:8080?q#f', 'http://localhost:8080/?q#f'],
    ['http://127.0.0.1/', 'http://127.0.0.1/'],
    ['https://a-1.b0.example/@me', 'https://a-1.b0.example/@me'],
    ['https://example.com/a b', 'https://example.com/a%20b'],
    ['https://example.com/é?中#👍', 'https://example.com/%C3%A9?%E4%B8%AD#%F0%9F%91%8D'],
    ['https://example.com/%41%zz%', 'https://example.com/%41%25zz%25'],
    ['https://example.com/it\'s"', 'https://example.com/it%27s%22'],
    ['https://example.com/a\\b', 'https://example.com/a%5Cb'],
    ['mailto:Pea.s+1@Example.com?subject=a b', 'mailto:Pea.s+1@example.com?subject=a%20b'],
  ])('takes %s', (text, expected) => {
    expect(addressOf(text)).toBe(expected)
  })

  it.each([
    '',
    'docs/shed.md',
    '//example.com',
    ' https://example.com',
    'javascript:alert(1)',
    'https:example.com',
    'https:///example.com',
    'https://',
    'https://me@example.com',
    'https://me:pea@example.com',
    'https://example.com@example.org',
    'https://example.com\\@example.org',
    'https://example.com\\',
    'https://example.com.',
    'https://a..b',
    'https://-a.b',
    'https://a_b.example',
    'https://bücher.example',
    'https://xn--bcher-kva.example',
    'https://exa mple.com',
    'https://a%41.example',
    'https://[::1]/',
    'https://1.2.3',
    'https://256.1.1.1',
    'https://127.0.0.08',
    'https://010.0.0.1',
    'https://1.2.3.4.',
    'https://a.0x1',
    'https://example.com:',
    'https://example.com:0x1',
    'https://example.com:65536',
    'mailto:a',
    'mailto://a@example.com',
    'mailto:a@example.com,b@example.com',
    'mailto:a@127.0.0.1',
  ])('refuses %j', (text) => {
    expect(addressOf(text)).toBeUndefined()
  })

  it('takes no more than tx does, as tx counts', () => {
    const start = 'https://example.com/'
    expect(addressOf(start + 'a'.repeat(2_028))).toHaveLength(2_048)
    expect(addressOf(start + 'a'.repeat(2_029))).toBeUndefined()
    expect(addressOf(`${start}${'a'.repeat(2_025)}'`)).toHaveLength(2_048)
    expect(addressOf(`${start}${'a'.repeat(2_026)}'`)).toBeUndefined()
    // The `/` after a host counts too.
    expect(addressOf(`https://example.com?${'a'.repeat(2_027)}`)).toHaveLength(2_048)
    expect(addressOf(`https://example.com?${'a'.repeat(2_028)}`)).toBeUndefined()
  })

  it('gives addresses that a browser reads without a change', () => {
    const parts = ['/', '..', '?', '#', '%', '%2', '%41', '\\', '@', ':', "'", '"', '<', ' ', 'é']
    for (const first of parts)
      for (const second of parts)
        for (const third of parts) {
          const address = addressOf(`https://example.com/a${first}${second}${third}`) ?? ''
          const { href, host, username } = new URL(address)
          expect([host, username]).toEqual(['example.com', ''])
          if (!address.includes('..')) expect(href).toBe(address)
        }
  })
})
