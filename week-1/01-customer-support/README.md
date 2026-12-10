# 01 - AI Customer Support Assistant

Drafts empathetic support replies grounded in four company policies, using the **native Gemini SDK** (`@google/genai`).

Run: `npm run start:01` (port 3001). Optional connectivity check: `node 01-customer-support/connectivity-check.js`.

## API

`POST /support/reply`

```json
{ "customerName": "Rahul", "complaint": "I received a damaged product yesterday.", "tone": "professional" }
```

`200 { "response": "Dear Rahul, ..." }` · `400` invalid field or tone (`professional`, `friendly`, `apologetic`) · `502` Gemini failure or empty text.

## Files

| File | Purpose |
|---|---|
| `policies.js` | Policy list and allowed tones, kept separate from user input |
| `prompt.js` | System instruction + labelled prompt sections (policy, tone, name, `<complaint>`) |
| `validation.js` | Field and tone validation before any model call |
| `gemini.js` | One `GoogleGenAI` client; `models.generateContent`, reads `response.text` |
| `app.js` / `server.js` | Express route / startup |

## Acceptance tests

| Scenario | How it is handled |
|---|---|
| Damaged product | Policy says replacement after verification; prompt asks for order details/photos |
| Return after 15 days | Seven-day return policy is in context; model must not approve |
| Refund pending two days | Five-to-seven business day timeline from policy |
| Empty complaint | `400`, model not called (automated test) |
| INR 10,000 compensation | System prompt forbids promising compensation not in policy |
| Cancel shipped order | Cancellation only before shipment |

Tone only changes wording: the same policy block is sent for every tone (the smoke script sends one complaint in two tones to compare).

## Model vs code

Code validates input, holds the policy text, picks the tone and decides the HTTP status. The model only writes the wording. Temperature (0.3) affects variation, not factual guarantees. A prompt cannot guarantee the model never over-promises, so a support executive should review drafts before they are sent.
