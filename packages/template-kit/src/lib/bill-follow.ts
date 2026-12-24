// "Follow this bill" in the visitor's browser: what the card's script
// (components/bills/Follow.astro) does with the form. On submit it posts one
// JSON body to the card's `data-post` address, BackGold's public follow route
// on the site's own host (lib/bills.ts billFollowOf): the bill's slug, the
// address typed, and the honeypot field when something filled it. A 201
// takes the form away and says the address is following; an address whose
// domain takes no mail says so; any other answer, or none, asks to try again
// and gives the button back. The route answers every accepted follow the
// same way, so the card never says whether the address was already
// following.
//
// Which line answers which response is a pure function, so the tests pin it
// without a document.

/** What the card does with the follow route's answer. */
export type BillFollowOutcome = { kind: 'following' } | { kind: 'error'; message: string }

/** The line shown once the address is following. */
export function billFollowingLine(email: string): string {
  return `You are following this bill. We sent a note to ${email} so you know it worked.`
}

/** The follow route's answer as the card acts on it; a status of 0 is a request that got no answer. */
export function billFollowOutcome(status: number, body: unknown): BillFollowOutcome {
  if (status === 201) return { kind: 'following' }
  const code = body !== null && typeof body === 'object' ? (body as { code?: unknown }).code : undefined
  if (code === 'EMAIL_UNDELIVERABLE') return { kind: 'error', message: 'That address does not take mail. Check it and try again.' }
  return { kind: 'error', message: 'That did not go through. Try again in a moment.' }
}

/** The body the follow route takes: the honeypot only when something filled it. */
export function billFollowBody(slug: string, email: string, website: string): { slug: string; email: string; website?: string } {
  return website ? { slug, email, website } : { slug, email }
}

/** Wires one card: its form's submit, its status line and the line that replaces the form. */
export function initBillFollow(card: Element): void {
  const post = card.getAttribute('data-post') ?? ''
  const slug = card.getAttribute('data-slug') ?? ''
  const form = card.querySelector<HTMLFormElement>('[data-bill-follow-form]')
  const email = form?.querySelector<HTMLInputElement>('[name="email"]')
  const website = form?.querySelector<HTMLInputElement>('[name="website"]')
  const submit = form?.querySelector<HTMLButtonElement>('[data-bill-follow-submit]')
  const status = form?.querySelector<HTMLElement>('[data-bill-follow-msg]')
  const done = card.querySelector<HTMLElement>('[data-bill-follow-done]')
  if (!form || !email || !post || !slug) return

  const say = (text: string, error: boolean): void => {
    if (!status) return
    status.textContent = text
    if (error) status.setAttribute('data-tone', 'error')
    else status.removeAttribute('data-tone')
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const address = email.value.trim()
    if (!address) {
      email.setAttribute('aria-invalid', 'true')
      say('Type your email address.', true)
      email.focus()
      return
    }
    email.removeAttribute('aria-invalid')
    say('', false)
    if (submit) submit.disabled = true
    fetch(post, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(billFollowBody(slug, address, website?.value ?? '')),
    })
      .then((res) => res.json().then((body: unknown) => billFollowOutcome(res.status, body), () => billFollowOutcome(res.status, null)))
      .catch(() => billFollowOutcome(0, null))
      .then((outcome) => {
        if (outcome.kind === 'error') {
          if (submit) submit.disabled = false
          say(outcome.message, true)
          return
        }
        if (!done) {
          say(billFollowingLine(address), false)
          return
        }
        done.textContent = billFollowingLine(address)
        done.hidden = false
        form.remove()
        done.focus()
      })
  })
}
