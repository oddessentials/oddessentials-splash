# Contact and inquiry experience for a premium, principal-led consultancy: forms, spam protection and architecture (as of Dec 2026)

Notes researched 2026-12-12. Each source is dated where a date could be found. "Measured" means the source reports data. "Opinion" means guidance with no data behind it. Most of the conversion literature comes from vendor blogs, which are flagged as such.

## 1. Contact methods: mailto links vs contact forms vs booking links

### Takeaway
The best usability evidence (NN/g, 2019) says business users want a visible email address, and a phone number where there is one. They distrust a form that replaces direct contact. Forms are acceptable when they sit alongside direct contact and have only 3–5 fields. No independent evidence was found that a booking link outperforms a form for B2B inquiries. The pro-booking claims come from scheduling vendors.

### Cited Findings
- NN/g "'Contact Us' Page Guidelines" (Anna Kaley, 2019-08-18; qualitative study with 20 business professionals on 40 corporate sites):
  - Offer a form only alongside phone and email, never instead of them. With a form, users felt they lost control and were unsure anyone would reply. [NN/g](https://www.nngroup.com/articles/contact-us-pages/)
  - A participant said: "What if my message gets lost? It makes them seem suspicious to me." [NN/g](https://www.nngroup.com/articles/contact-us-pages/)
  - If you use a form, keep it to 3–5 fields and ask only for what you need in order to reply (Guideline 8). Opinion backed by qualitative data. [NN/g](https://www.nngroup.com/articles/contact-us-pages/)
  - Don't require an account or sign-in to make contact (Guideline 9). [NN/g](https://www.nngroup.com/articles/contact-us-pages/)
  - "Some business-to-business users prefer the phone, while others prefer email." Most participants preferred phone for urgent matters. [NN/g](https://www.nngroup.com/articles/contact-us-pages/)
  - The article does not discuss mailto links specifically. Flagged as 7 years old, but no newer NN/g contact-page study was found. [NN/g](https://www.nngroup.com/articles/contact-us-pages/)
- Known problems with mailto links (practitioner opinion, not measured):
  - When no desktop mail client is configured, the link fails or opens a blank or unwanted app, which breaks the user-control heuristic. [Seibert Group blog](https://seibert.group/blog/en/why-mailto-links-should-be-avoided-on-websites/)
  - The address is hard to copy. [Medium / Inside Design](https://medium.com/inside-design/nano-brewed-interactions-c84db538050a); [CSS-Tricks "I generally like mailto:"](https://css-tricks.com/?p=319511)
  - Screen readers announce mailto links inconsistently: JAWS says "mail link", while NVDA and iOS VoiceOver do not (W3C WAI-IG list, 2021). [W3C WAI-IG](https://lists.w3.org/Archives/Public/w3c-wai-ig/2021JulSep/0086.html)
- Booking links:
  - Calendly's own blog recommends replacing "contact us" with a booking link. This is vendor opinion. [Calendly](https://calendly.com/blog/demand-generation-calendly.html)
  - OnceHub argues that contact forms let intent fade. Also vendor opinion. [OnceHub](https://oncehub.com/blog/b2b-lead-generation-strategies-powered-by-automated-scheduling)
  - RevenueHero reports a 62% median rate from qualified form submission to booked meeting, with top performers at 78% or higher. This is vendor data from B2B SaaS demo flows. [RevenueHero](https://www.revenuehero.io/blog/demo-form-conversion-benchmarks-for-b2b-saas)
  - Growthspree claims 30–50% of people drop off between submitting a form and booking a calendar slot. The claim is unsourced. [Growthspree](https://www.growthspreeofficial.com/blogs/b2b-saas-demo-page-conversion-killers-300-companies-analyzed)
  - In a CrazyEgg/Unbounce test, a "Schedule a Demo" CTA converted at 1.71%, against 15.33% for a different offer (a video). This is a single test that shows how much the offer framing matters. [CrazyEgg](https://crazyegg.com/blog/scheduling-demo-destruction)

### Inferences
- For a principal-led firm, a reasonable default is a plainly visible email address (shown as text, so it can be copied, not only as a mailto link) next to a short form. A booking link fits best after qualification, for example in the reply email, rather than as the cold front door. An open calendar can also undercut the scarcity a premium firm wants to signal. That last point is opinion.
- The redundancy NN/g recommends also covers the cases where a form fails: blocked JavaScript, a Turnstile failure, or the Worker being down.

### Gaps
- No NN/g or Baymard study specifically on mailto links was found.
- No independent controlled comparison of booking widgets vs forms for B2B or consulting inquiries was found.

## 2. Form length, qualifying questions and lead quality

### Takeaway
The measured evidence is old and mostly about conversion rate, not lead quality. Fewer fields usually means more submissions. However, several tests show that adding fields or splitting the form into steps raised conversion, and how the fields are labelled matters as much as how many there are. Lead-quality figures are almost all vendor anecdotes. Budget questions are contested: use ranges, make the question optional, and include a "not yet determined" option.

### Cited Findings
- HubSpot, Dan Zarrella's analysis of more than 40,000 customer landing pages (undated, probably around 2010–2011; old):
  - Conversion fell as the number of fields rose, but by less than expected. [HubSpot](https://blog.hubspot.com/blog/tabid/6307/bid/6746/which-types-of-form-fields-lower-landing-page-conversions.aspx)
  - Multiple textareas had "a powerful depressing effect" on conversion, and multiple dropdowns were also linked to lower conversion. Single-line text fields had little effect. [HubSpot](https://blog.hubspot.com/blog/tabid/6307/bid/6746/which-types-of-form-fields-lower-landing-page-conversions.aspx)
  - Questions about age, phone and street address lowered conversion. [HubSpot](https://blog.hubspot.com/blog/tabid/6307/bid/6748/3-form-fields-that-kill-landing-page-conversion-rates.aspx)
  - Buttons labelled "Submit" converted worse. [HubSpot](https://blog.hubspot.com/blog/tabid/6307/bid/6746/which-types-of-form-fields-lower-landing-page-conversions.aspx)
  - No per-field effect sizes or significance tests are reported. [HubSpot](https://blog.hubspot.com/blog/tabid/6307/bid/6746/which-types-of-form-fields-lower-landing-page-conversions.aspx)
- Venture Harbour, "How form length impacts conversion rates" (updated 2026-04-09; original probably 2017):
  - Marketo (2011): fewer fields raised conversion. [Venture Harbour](https://ventureharbour.com/how-form-length-impacts-conversion-rates/)
  - Michael Aagaard (Unbounce): removing fields cut conversion by 14%. Restoring them and rewording the labels gave +19.21%. [Venture Harbour](https://ventureharbour.com/how-form-length-impacts-conversion-rates/)
  - MarketingExperiments: a 15-field variant beat 11 fields by 109%. Asking more questions on a membership form gave +226%. [Venture Harbour](https://ventureharbour.com/how-form-length-impacts-conversion-rates/)
  - No lead-quality metrics are reported. [Venture Harbour](https://ventureharbour.com/how-form-length-impacts-conversion-rates/)
- Multi-step forms: Venture Harbour reports self-measured gains of "up to 300%" on its own enquiry form, with baselines that differ between its posts (0.96%→8.1% in one, 1.3%→8.2% in another). Treat these as self-reported marketing figures. [Venture Harbour](https://ventureharbour.com/multi-step-lead-forms-get-300-conversions/)
- Factors.ai study of more than 50,000 sessions, as reported secondhand: B2B demo forms converted at 41% with 1–3 fields, 51% with 4–6 fields, and 30.6% with 7 or more. The primary source was not verified. [Blastform](https://www.blastform.io/en/b2b-form-conversion-rate-benchmark/); [IvyForms](https://ivyforms.com/blog/best-form-fields-for-capturing-high-quality-leads/)
- The "each field past five costs 4.1%" figure is widely repeated and attributed to HubSpot data. No primary source was found, so treat it as unverified. [Brixon](https://brixongroup.com/en/lead-forms-in-b2b-the-perfect-balancing-act-between-data-depth-and-conversion-rate)
- Brixon claims that an open-text "challenge" field on consulting firms' forms lowered conversion by 5.3% but raised sales acceptance rate by 28%. The figure is unverified. [Brixon](https://brixongroup.com/en/lead-forms-in-b2b-the-perfect-balancing-act-between-data-depth-and-conversion-rate)
- Baymard (2024-06-26, about e-commerce checkout, so only an analogy here):
  - The average checkout has 11.3 fields, while most sites need about 8. Field count hurts usability more than step count does. [Baymard](https://www.baymard.com/blog/checkout-flow-average-form-fields)
  - 42% of participants typed their full name into a "first name" field, which argues for a single "Name" field. [Baymard](https://www.baymard.com/blog/checkout-flow-average-form-fields)
  - Baymard recommends tucking optional fields such as company and phone behind a link. [Baymard](https://www.baymard.com/blog/checkout-flow-average-form-fields)
- Budget questions (vendor and practitioner opinion only):
  - Use ranges such as "Under $50K", "$50K–$150K" and "Budget not yet determined", and make the question optional while keeping timeline required. [OrbitForms](https://orbitforms.ai/blog/inquiry-forms-for-consulting-firms)
  - Counter-view: one firm omits budget entirely because people are "less than candid" at this stage, and discusses money face to face. [JLC Online](https://www.jlconline.com/business/sales-marketing/online-lead-sheet/)
  - Another vendor blog argues that a dropdown of dollar ranges drives executives away. [OrbitForms](https://orbitforms.ai/blog/contact-forms-for-consulting-websites)

### Inferences
- A defensible minimal form for this firm has these fields:
  - Name (one field)
  - Work email
  - Company (optional)
  - "What are you trying to get done?" (one textarea)
  - An optional timeline select
  - Possibly an optional budget band with a "Not sure yet" choice
- One textarea is fine. HubSpot's penalty was for *multiple* textareas.
- Skip the phone field. HubSpot and other sources show phone fields hurt conversion.
- For a high-fee firm, lead quality matters more than volume, so one or two well-labelled qualifying questions are justified. The evidence that labels and framing matter (Aagaard) is stronger than the evidence that raw field count matters.

### Gaps
- The Zuko form-analytics benchmarks were not retrieved.
- No independent, peer-reviewed study linking field count to B2B lead quality, such as sales-accepted or closed-won rates, was found.
- No primary data was found on how elite consultancies phrase budget questions. What exists is vendor blogs only.

## 3. Form UX and accessibility (WCAG 2.2), confirmation, response time and autoresponders

### Takeaway
Use a single column, visible labels, an "(optional)" marker instead of asterisks, validation after the user leaves a field, and a specific response-time promise. Since 2019, NN/g has found that users expect a reply within about 24 hours. HBR's 2011 audit found that contacting a lead within an hour made qualifying it roughly 7 times as likely. WCAG 2.2 adds criteria relevant to multi-step forms and to help placement.

### Cited Findings
- Single-column layout:
  - NN/g says research consistently shows single-column layouts outperform multi-column ones on completion rates. [NN/g, 4 principles to reduce cognitive load](https://nngroup.com/articles/4-principles-reduce-cognitive-load)
  - In CXL's study, the single-column form was completed 15.4 seconds faster than the multi-column one (n=356 vs n=346). This is measured. [CXL](https://cxl.com/form-design-best-practices/)
- Marking required and optional fields: write "(optional)" in the label rather than using an asterisk for required fields. These are design-system guidelines (opinion). [UK Parliament design system](https://designsystem.parliament.uk/how-tos/designing-forms/); [Aon design system](https://designsystem.aon.com/components-3/form-elements/form-inputs)
- Inline validation:
  - Show it after the user moves to the next field, not while they are still typing. [Aon](https://designsystem.aon.com/components-3/form-elements/form-inputs)
  - Clear the error as soon as it is fixed. [CXL](https://cxl.com/form-design-best-practices/)
- WCAG 2.2 (W3C Recommendation, 2023-10-05; still the current version):
  - 3.3.7 Redundant Entry (A): don't make users re-enter information they already gave in the same process. This matters for multi-step forms. [W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
  - 3.3.8 Accessible Authentication (Minimum, AA): no cognitive-function tests such as puzzles. It applies to authentication, not contact forms, but it is relevant if a CAPTCHA puzzle is used. [W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
  - 2.5.8 Target Size (AA): targets at least 24×24 CSS px. [W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
  - 3.2.6 Consistent Help (A): contact mechanisms that appear on several pages should appear in the same relative order. [W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- Response time:
  - Most users expect a reply to email or a form within 24 hours. State hours and time zones, then meet them. [NN/g, 2019](https://www.nngroup.com/articles/contact-us-pages/)
- HBR, "The Short Life of Online Sales Leads" (Oldroyd, McElheran, Elkington, HBR March 2011; old but measured):
  - Firms that tried to contact a lead within an hour were nearly 7 times as likely to qualify it as firms that waited even an hour longer. They were more than 60 times as likely as firms that waited 24 hours or more. [BYU ScholarsArchive](https://scholarsarchive.byu.edu/facpub/9711)
  - In an audit of 2,241 US firms, 37% replied within an hour, 24% took more than 24 hours, and 23% never replied. [BYU ScholarsArchive](https://scholarsarchive.byu.edu/facpub/9711)
  - Caution: secondary sources often misstate this finding as being about closing sales, but it is about qualifying leads. [BYU ScholarsArchive](https://scholarsarchive.byu.edu/facpub/9711)

### Inferences
- After submit, show an on-page confirmation, keeping focus management in mind and announcing it with role="status". It should repeat what was sent, name who will reply, and give when ("I reply personally within one business day, US Eastern"). It should also offer the email address as a fallback.
- A short autoresponder from the principal's address, with a reply-to set to the principal, confirms delivery and closes the "did it get lost?" worry NN/g documented.
- A reference number adds little for a single-person firm. That is opinion.

### Gaps
- The W3C WAI Forms Tutorial was not fetched directly. Its guidance on labels, grouping and notifications is standard and should be checked at https://www.w3.org/WAI/tutorials/forms/
- No measured data on autoresponder effects was found.

## 4. Application-style ("apply to work with us") intake

### Takeaway
No measured evidence was found. Whether selective intake signals "premium" or feels like gatekeeping is opinion only. NN/g's finding that heavy forms make users feel they have lost control and become suspicious argues for keeping any selectivity in the copy, not in field count.

### Cited Findings
- Users resented having to fill out a form "considering all you want to do is talk to them". [NN/g, 2019](https://www.nngroup.com/articles/contact-us-pages/)
- Long multi-step forms can still convert when the questions feel relevant, for example a 30+ question form split into 4 steps converted at 53%. This is self-reported and from a consumer setting. [Venture Harbour](https://ventureharbour.com/how-form-length-impacts-conversion-rates/)
- Vendors suggest routing prospects with lower budgets to other offers rather than turning them away. Opinion. [OrbitForms](https://orbitforms.ai/blog/lead-qualification-forms-for-consultants)

### Inferences
- A middle path: a short form with copy that states fit criteria ("I take on a few engagements a quarter; the best fits are...") to set the bar, without an "application" framing.

### Gaps
- No study comparing "apply" framing with "contact" framing for professional services was found.

## 5. Spam protection and privacy

### Takeaway
Turnstile (free, managed mode recommended) requires server-side Siteverify. Tokens last 300 seconds and are single-use. Cloudflare claims WCAG 2.2 AA conformance, but this is self-declared and no independent audit was found. Invisible mode requires a privacy-policy disclosure. Honeypots are cheap and invisible to users. They need `aria-hidden`, `tabindex="-1"` and `autocomplete="off"` to avoid trapping screen-reader and autofill users, and no controlled data on their effectiveness exists. Workers rate limiting is approximate, counted per location, and should not be keyed on IP alone. A US LLC is generally outside GDPR unless it targets people in the EU.

### Cited Findings
- Turnstile Siteverify (docs dateModified 2026-12-01):
  - Request: `POST https://challenges.cloudflare.com/turnstile/v0/siteverify` with `secret` and `response`. `remoteip` and an `idempotency_key` (UUID) are optional. [Cloudflare docs](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
  - "You must call the Siteverify API". The widget alone does not protect a form. [Cloudflare docs](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
  - Tokens are valid for 300 seconds, are at most 2048 characters, and are single-use. Reuse detection is eventually consistent: Cloudflare's goal is to reject at least 99% of repeats that arrive 5 seconds or more after the first success. [Cloudflare docs](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
  - Error codes include `timeout-or-duplicate`, `invalid-input-response` and `internal-error` (retry on the last). [Cloudflare docs](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
- Turnstile widget modes (docs dateModified 2026-04-16):
  - Managed mode (recommended) asks for a checkbox only when needed.
  - Non-interactive mode shows a spinner.
  - Invisible mode shows nothing. As a condition of enabling it, you must reference the Turnstile Privacy Addendum in your own privacy policy.
  - The site's CSP must allow `challenges.cloudflare.com`.
  - [Cloudflare docs](https://developers.cloudflare.com/turnstile/concepts/widget/)
- Turnstile accessibility and privacy (docs dateModified 2026-08-14):
  - "Turnstile is WCAG 2.2 AA compliant." [Cloudflare Turnstile overview](https://developers.cloudflare.com/turnstile/index.md); [Troubleshooting FAQ](https://developers.cloudflare.com/turnstile/troubleshooting/troubleshooting-faqs)
  - An earlier search snippet showed the FAQ claiming AAA, and the 2022 GA blog said 2.1 AA. The current pages say 2.2 AA. [Cloudflare blog, Turnstile GA](https://blog.cloudflare.com/turnstile-ga/)
  - Competitors note the claim is self-declared, with no independent audit. They are biased sources. [Friendly Captcha](https://friendlycaptcha.com/insights/cloudflare-turnstile-accessibility/)
  - "Turnstile does not access, store, or transmit user communications, form entries, or other page inputs". [Cloudflare](https://developers.cloudflare.com/turnstile/index.md)
  - The docs do not describe behaviour for users without JavaScript, with Tor, or with strict privacy browsers. [Troubleshooting FAQ](https://developers.cloudflare.com/turnstile/troubleshooting/troubleshooting-faqs)
- Turnstile pre-clearance (docs dateModified 2026-10-23):
  - It issues a `cf_clearance` cookie so the visitor can skip WAF challenges on the zone. [Cloudflare docs](https://developers.cloudflare.com/turnstile/concepts/pre-clearance-support)
  - It is off by default (`no_clearance`) and requires the widget hostname to match a Cloudflare zone with WAF rules. [Cloudflare docs](https://developers.cloudflare.com/turnstile/concepts/pre-clearance-support)
  - Siteverify is still required. [Cloudflare docs](https://developers.cloudflare.com/turnstile/concepts/pre-clearance-support)
  - It is aimed at SPAs and API calls, so it is not needed for a single contact form, and leaving it off avoids a cookie. [Cloudflare docs](https://developers.cloudflare.com/turnstile/concepts/pre-clearance-support)
- Honeypots (practitioner guidance; no measured effectiveness data):
  - Standard safeguards are `aria-hidden="true"`, `tabindex="-1"` and `autocomplete="off"`. [OpenReplay](https://blog.openreplay.com/honeypot-fields-stop-bots/)
  - Password managers can fill honeypots and cause real users to be rejected. Some sites add `data-1p-ignore`. [TYPO3 docs](https://docs.typo3.org/p/davidkohr/ke-search-honeypot/13.4/en-us/KnownProblems/Index.html); [DEV](https://dev.to/alexisfranorge/why-your-honeypot-catches-humans-not-bots-3bcd)
  - Accessibility checkers flag honeypots that have no label. [Drupal issue](https://www.drupal.org/project/honeypot/issues/2944843)
  - Some spam services have learned to skip hidden fields. [DEV](https://dev.to/alexisfranorge/honeypot-fields-bot-protection-thats-free-and-takes-5-minutes-2eid)
- Workers Rate Limiting binding (docs dateModified 2026-11-12):
  - Configured under `ratelimits` with `simple.limit` and a `simple.period` of 10 or 60 seconds. Requires Wrangler 4.36.0 or later. [Cloudflare docs](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
  - Counts are local to each location and eventually consistent, so requests can exceed the limit. [Cloudflare docs](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
  - The docs advise against keying on IP because IPs are shared. They recommend Durable Objects for a strict global limit. [Cloudflare docs](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- GDPR territorial scope (EDPB Guidelines 3/2018, final 2019):
  - Article 3(2) applies to non-EU controllers only when they intentionally target people in the EU (offering goods or services) or monitor their behaviour. "Inadvertent or incidental" contact is not enough. [EDPB](https://edpb.europa.eu/sites/edpb/files/files/file1/edpb_guidelines_3_2018_territorial_scope_en.pdf); [Covington Inside Privacy](https://www.insideprivacy.com/international/european-union/european-data-protection-board-issues-draft-guidelines-on-extra-territorial-application-of-the-gdpr/)
  - Signals of targeting include EU languages or currencies. A firm in scope must appoint an Article 27 EU representative. [EDPB](https://edpb.europa.eu/sites/edpb/files/files/file1/edpb_guidelines_3_2018_territorial_scope_en.pdf)

### Inferences
- A layered setup for a low-volume, high-value form:
  1. Honeypot plus a minimum time-to-submit check (zero UX cost)
  2. Turnstile in managed mode, validated server-side with an idempotency key
  3. A coarse rate limit
  4. Server-side length and type validation
- Avoid invisible mode unless the privacy policy is updated. Avoid pre-clearance, which adds a cookie and gives no benefit here.
- Even if GDPR likely doesn't apply, a short privacy notice next to the form is cheap and covers US state laws and EU visitors. It should say what is collected, why, who processes it (Cloudflare, the email provider), how long it is kept, and how to request deletion. Pair it with a short retention window, for example deleting stored inquiries after 12–24 months, or not storing them at all and relying on the email. These are opinion and inference, not legal advice.
- Always show a visible email fallback for users whom Turnstile blocks.

### Gaps
- Time-based checks: no measured effectiveness data was found.
- No independent accessibility audit of Turnstile was found.
- Turnstile's behaviour with Tor or JavaScript disabled is undocumented.
- US state privacy-law thresholds (CCPA etc.) were not researched. Small LLCs typically fall below the thresholds, but this is unverified here.

## 6. Architecture: static GitHub Pages site plus a Cloudflare Worker endpoint, D1 and Resend

### Takeaway
A Worker on a Custom Domain (such as api.oddessentials.ai) is straightforward when the zone is on Cloudflare: DNS and the certificate are created automatically. The Worker must handle CORS itself for the cross-origin POST from the Pages origin, call Siteverify, and send through Resend with an Idempotency-Key. D1 is optional. Sending email only, with no database, is the simplest form that still meets the brief.

### Cited Findings
- Workers Custom Domains (docs dateModified 2026-11-12):
  - Cloudflare creates the DNS record and an Advanced Certificate automatically. [Cloudflare docs](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
  - A Custom Domain sends all paths on the hostname to the Worker. [Cloudflare docs](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
  - It cannot be created on a hostname that already has a CNAME record. [Cloudflare docs](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
  - Wildcards are not supported. [Cloudflare docs](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
  - Deleting the domain leaves the certificate behind. [Cloudflare docs](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
- Resend send API:
  - `POST https://api.resend.com/emails` with a Bearer key. `from`, `to` (up to 50) and `subject` are required. [Resend docs](https://resend.com/docs/api-reference/emails/send-email)
  - An optional `Idempotency-Key` header is supported. Keys expire after 24 hours and can be up to 256 characters. [Resend docs](https://resend.com/docs/api-reference/emails/send-email)
  - Reply-to is supported. The exact field name should be confirmed in the docs; it is `reply_to` in Resend's API. [Resend docs](https://resend.com/docs/api-reference/emails/send-email)
- Siteverify must be called from the backend only, because the secret key must never ship to the browser. [Cloudflare docs](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)

### Inferences
- The flow:
  1. The form on oddessentials.ai posts JSON to api.oddessentials.ai.
  2. The Worker answers the OPTIONS preflight, with `Access-Control-Allow-Origin` set to the exact origin, not `*`.
  3. It checks the honeypot and the time-to-submit check, then applies the rate limit.
  4. It calls Siteverify, using the inquiry ID as the idempotency key.
  5. It sends two Resend emails: a notification to the principal with reply-to set to the prospect, and an autoresponder to the prospect.
  6. It returns 200, and the page swaps in the confirmation.
- Optionally, write a D1 row as an audit trail, with a scheduled purge.
- Submitting as `application/x-www-form-urlencoded` (a CORS "simple request") avoids the preflight. Note this would need an exception or update to validate.mjs's external-request rules. This is inference.
- CLAUDE.md says validate.mjs allows only GA4 as an external script, so adding the Turnstile script would require changing that invariant.

### Gaps
- Cloudflare's current docs on D1 (pricing, limits) and Workers CORS were not fetched in this pass. Check https://developers.cloudflare.com/d1/ and https://developers.cloudflare.com/workers/examples/cors-header-proxy/ before building.
- Resend's domain-verification requirement and rate limits were not shown on the fetched page.
- No 2025–2026 change announcements were found for Pages Functions vs Workers.
