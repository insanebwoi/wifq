// WhatsApp Cloud API, using an approved "authentication" template with a copy-code button.
export function whatsappSender({ WHATSAPP_TOKEN: token, WHATSAPP_PHONE_ID: from, WHATSAPP_TEMPLATE: name, WHATSAPP_LANG: lang = 'en', WHATSAPP_API_VERSION: version = 'v23.0' }) {
  if (!token || !from || !name) return null;
  return async (to, code) => {
    const parameters = [{ type: 'text', text: code }];
    const res = await fetch(`https://graph.facebook.com/${version}/${from}/messages`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        messaging_product: 'whatsapp', to, type: 'template',
        template: { name, language: { code: lang }, components: [
          { type: 'body', parameters },
          { type: 'button', sub_type: 'url', index: '0', parameters },
        ] },
      }),
    });
    if (!res.ok) throw new Error(`WhatsApp refused the message (${res.status})`);
  };
}
