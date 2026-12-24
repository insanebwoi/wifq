# WhatsApp sign-in code: template for Meta

Submit in WhatsApp Manager > Message templates > Create template.

| Field | Value |
| --- | --- |
| Category | Authentication (One-time passcode) |
| Name | `wifq_login_code` |
| Language | English (`en`) |
| Code delivery | Copy code |
| Security recommendation | On |
| Expiration | 5 minutes |
| Button text | Copy code |

Meta fixes the wording of authentication templates. The message will read:

> 482913 is your verification code. For your security, do not share this code.
> This code expires in 5 minutes.
> [Copy code]

The same request through the API (`POST https://graph.facebook.com/v27.0/<WABA_ID>/message_templates`):

```json
{
  "name": "wifq_login_code",
  "language": "en",
  "category": "authentication",
  "components": [
    { "type": "body", "add_security_recommendation": true },
    { "type": "footer", "code_expiration_minutes": 5 },
    { "type": "buttons", "buttons": [{ "type": "otp", "otp_type": "copy_code", "text": "Copy code" }] }
  ]
}
```

After approval, set on the server: `WHATSAPP_TEMPLATE=wifq_login_code`, `WHATSAPP_LANG=en`, `WHATSAPP_PHONE_ID`, `WHATSAPP_TOKEN`.
The 5 minutes must stay the same as in `lib/app.mjs`. The language must match the approved template exactly.

Source: https://developers.facebook.com/docs/whatsapp/business-management-api/authentication-templates/copy-code-button-authentication-templates (read 24 Dec 2026)
