export interface EmailNotification {
  to: string;
  subject: string;
  text: string;
}

/**
 * Lightweight transactional email helper (§13).
 * Uses RESEND_API_KEY when configured; falls back safely to structured logging.
 */
export async function sendTransactionalEmail(
  payload: EmailNotification
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? 'Digital Heroes <noreply@digitalheroes.co.in>';

  if (!apiKey) {
    console.info('[email:fallback]', { from, ...payload });
    return;
  }

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [payload.to],
        subject: payload.subject,
        text: payload.text,
      }),
    });
  } catch (err) {
    console.error('[email:error]', err);
  }
}
