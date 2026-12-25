// The addresses that a link can have. tx refuses a whole screen for one address that it does not
// accept, so this takes only a form that it surely does, and spells it as tx would.
/** The longest address that tx takes. */
const maxAddress = 2_048

const web = /^(https?):\/\/([a-z\d.-]+)(?::([1-9]\d{0,4}))?(?![^/?#])/i
const mail = /^mailto:([a-z\d][a-z\d.+_-]*)@([a-z\d.-]+)(?![^?])/i

const name =
  /^(?:(?!xn--)[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)*(?!xn--)[a-z](?:[a-z\d-]{0,61}[a-z\d])?$/
const number = /^(?:(?:0|[1-9]\d?|1\d\d|2[0-4]\d|25[0-5])(?:\.(?!$)|$)){4}$/

/** Encodes what an address cannot have, and keeps what is encoded already. */
const encode = (text: string) =>
  text.replace(/%(?![\da-f]{2})|'|[^\w%'!$&()*+,./:;=?@#[\]~-]+/gi, (found) =>
    found === "'" ? '%27' : encodeURIComponent(found),
  )

/** The address as tx takes it, or nothing when it could refuse it. */
export function addressOf(text: string): string | undefined {
  const isWeb = web.test(text)
  const found = (isWeb ? web : mail).exec(text)
  if (!found) return undefined
  const host = (found[2] ?? '').toLowerCase()
  const port = isWeb ? found[3] : undefined
  if (host.length > 253 || !(name.test(host) || (isWeb && number.test(host)))) return undefined
  if (Number(port ?? 0) > 65_535) return undefined
  const start = isWeb ? `${found[1]?.toLowerCase()}://` : `mailto:${found[1]}@`
  const rest = encode(text.slice(found[0].length))
  const path = isWeb && !rest.startsWith('/') ? `/${rest}` : rest
  const address = `${start}${host}${port ? `:${port}` : ''}${path}`
  return address.length <= maxAddress ? address : undefined
}
