export type AdminNotificationPayload = {
  kind: "profile" | "recommendation" | "service_request";
  title: string;
  summary: string;
  details: Array<{ label: string; value: string }>;
};

const DEFAULT_FROM_EMAIL = "KingdomLink <onboarding@resend.dev>";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getAdminUrl(): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") || "";
  return `${base}/admin`;
}

function getSafeHref(url: string): string {
  const trimmed = url.trim();
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  ) {
    return escapeHtml(trimmed);
  }
  return "#";
}

function buildAdminNotificationText(
  payload: AdminNotificationPayload,
  adminUrl: string,
): string {
  const lines = [payload.title, "", payload.summary, ""];
  for (const item of payload.details) {
    lines.push(`${item.label}: ${item.value}`);
  }
  lines.push("", `Open Admin Dashboard: ${adminUrl}`);
  return lines.join("\n");
}

function buildAdminNotificationHtml(
  payload: AdminNotificationPayload,
  adminUrl: string,
): string {
  const rows = payload.details
    .map(
      (item) =>
        `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#374151;vertical-align:top;width:160px;">${escapeHtml(item.label)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#111827;">${escapeHtml(item.value)}</td>
        </tr>`,
    )
    .join("");

  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background-color:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;padding:24px;">
      <h2 style="margin:0 0 8px;font-size:18px;line-height:1.4;color:#111827;">${escapeHtml(payload.title)}</h2>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4b5563;">${escapeHtml(payload.summary)}</p>
      ${
        rows
          ? `<table style="width:100%;border-collapse:collapse;margin:0 0 20px;font-size:14px;">${rows}</table>`
          : ""
      }
      <a href="${getSafeHref(adminUrl)}" style="display:inline-block;padding:10px 18px;background-color:#111827;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">Open Admin Dashboard</a>
    </div>
  </body>
</html>`;
}

export async function notifyAdmins(
  payload: AdminNotificationPayload,
): Promise<void> {
  try {
    const adminUrl = getAdminUrl();
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const alertEmailsRaw = process.env.ADMIN_ALERT_EMAILS?.trim();
    const webhookUrl = process.env.ADMIN_ALERT_WEBHOOK_URL?.trim();

    if (resendKey && alertEmailsRaw) {
      const to = alertEmailsRaw
        .split(",")
        .map((email) => email.trim())
        .filter(Boolean);

      if (to.length > 0) {
        try {
          const from =
            process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;
          const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from,
              to,
              subject: `[KingdomLink] ${payload.title}`,
              text: buildAdminNotificationText(payload, adminUrl),
              html: buildAdminNotificationHtml(payload, adminUrl),
            }),
            signal: AbortSignal.timeout(4500),
          });

          if (!res.ok) {
            const body = await res.text().catch(() => "");
            console.error(
              `Resend admin alert failed (${res.status}): ${body}`,
            );
          }
        } catch (err) {
          console.error("Failed to send Resend admin alert:", err);
        }
      }
    }

    if (webhookUrl) {
      try {
        const messageText = buildAdminNotificationText(payload, adminUrl);
        const res = await fetch(webhookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            content: messageText,
            text: messageText,
            event: payload.kind,
            title: payload.title,
            summary: payload.summary,
            details: payload.details,
            adminUrl,
          }),
          signal: AbortSignal.timeout(4500),
        });

        if (!res.ok) {
          const body = await res.text().catch(() => "");
          console.error(`Admin webhook alert failed (${res.status}): ${body}`);
        }
      } catch (err) {
        console.error("Failed to send admin webhook alert:", err);
      }
    }
  } catch (err) {
    console.error("notifyAdmins unexpected error:", err);
  }
}

export async function sendAdminAuthEmail(input: {
  to: string;
  subject: string;
  heading: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
}): Promise<boolean> {
  try {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (!resendKey) {
      return false;
    }

    const from = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM_EMAIL;
    const text = `${input.heading}\n\n${input.body}\n\n${input.ctaLabel}: ${input.ctaUrl}`;
    const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background-color:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#111827;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:12px;padding:24px;">
      <h2 style="margin:0 0 12px;font-size:18px;line-height:1.4;color:#111827;">${escapeHtml(input.heading)}</h2>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#4b5563;">${escapeHtml(input.body)}</p>
      <a href="${getSafeHref(input.ctaUrl)}" style="display:inline-block;padding:10px 18px;background-color:#111827;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:600;">${escapeHtml(input.ctaLabel)}</a>
    </div>
  </body>
</html>`;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to.trim()],
        subject: input.subject,
        text,
        html,
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error(`Resend auth email failed (${res.status}): ${body}`);
      return false;
    }

    return true;
  } catch (err) {
    console.error("Failed to send admin auth email:", err);
    return false;
  }
}
