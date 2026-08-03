// Pluggable SMS sender. Defaults to only logging the code to the server
// console (no external account needed) so the whole OTP flow is testable in
// local dev for free. Set SMS_PROVIDER=twilio or SMS_PROVIDER=msg91 (and
// that provider's vars in .env) to actually deliver a real text to the
// patient's phone. sendOtpSms's signature is the only thing the rest of the
// app depends on, so swapping in a different provider's API later only
// means rewriting the body of this one function.
export async function sendOtpSms(phone, code) {
  const provider = process.env.SMS_PROVIDER || "console";

  // Always visible in the backend terminal, regardless of provider — handy
  // while testing (no need to dig through a phone), and it's the *only*
  // place the code shows up at all when SMS_PROVIDER is left as "console".
  if (process.env.NODE_ENV !== "production" || provider === "console") {
    console.log(`[OTP] ${phone} -> ${code}  (provider: ${provider})`);
  }

  if (provider === "msg91") {
    const { MSG91_AUTH_KEY, MSG91_TEMPLATE_ID, MSG91_OTP_VAR_NAME } = process.env;
    if (!MSG91_AUTH_KEY || !MSG91_TEMPLATE_ID) {
      throw new Error(
        "SMS_PROVIDER=msg91 but MSG91_AUTH_KEY / MSG91_TEMPLATE_ID aren't set in .env"
      );
    }
    // MSG91's Flow API wants the number with country code and no "+" or
    // leading zero. patientPhone is stored as a bare 10-digit Indian
    // number elsewhere in this app, so default to prefixing 91 — but pass
    // through anything that already looks like it has a country code.
    const digits = phone.replace(/\D/g, "");
    const mobile = digits.length === 10 ? `91${digits}` : digits;
    // The DLT-approved template's placeholder is usually named "OTP", but
    // template authors can call it anything — let that be configurable
    // instead of assuming.
    const varName = MSG91_OTP_VAR_NAME || "OTP";

    const res = await fetch("https://control.msg91.com/api/v5/flow/", {
      method: "POST",
      headers: {
        authkey: MSG91_AUTH_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        template_id: MSG91_TEMPLATE_ID,
        short_url: "0",
        recipients: [{ mobiles: mobile, [varName]: code }],
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.type === "error") {
      throw new Error(`MSG91 send failed: ${data.message || res.statusText || "unknown error"}`);
    }
    return;
  }

  if (provider === "twilio") {
    const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER } = process.env;
    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM_NUMBER) {
      throw new Error(
        "SMS_PROVIDER=twilio but TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM_NUMBER aren't set in .env"
      );
    }
    // Lazy-imported so `npm install twilio` is only needed once this is
    // actually switched on — console mode (the default) has zero extra
    // dependencies.
    const { default: Twilio } = await import("twilio");
    const client = Twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
    await client.messages.create({
      to: phone,
      from: TWILIO_FROM_NUMBER,
      body: `Your Opscare verification code is ${code}. It expires in ${process.env.OTP_EXPIRY_MINUTES || 5} minutes.`,
    });
    return;
  }

  // provider === "console": nothing left to do, the log line above already
  // handles it. Kept as the final branch (rather than an early return) so
  // an unrecognized SMS_PROVIDER value falls back here instead of silently
  // sending nothing.
}

// Sent once, right after a booking (or reschedule) succeeds — separate from
// sendOtpSms above because it's a different message with different content,
// and (for MSG91) DLT requires every distinct message template to be
// registered and approved on its own; the OTP template can't just be reused
// here with different variables filled in.
//
// Deliberately never throws. A patient's booking has already succeeded by
// the time this runs (see createAppointment/rescheduleAppointment in
// appointmentController.js) — a delivery hiccup on the confirmation text is
// a "log and move on" situation, not something that should turn an
// otherwise-successful appointment into a 500 for the patient.
export async function sendAppointmentConfirmationSms(phone, { code, doctorName, date, time }) {
  const provider = process.env.SMS_PROVIDER || "console";
  const dateLabel = new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const message = `Your Opscare appointment ${code} with Dr. ${doctorName} is confirmed for ${time} on ${dateLabel}. Show this code at the front desk.`;

  if (process.env.NODE_ENV !== "production" || provider === "console") {
    console.log(`[BOOKING CONFIRMATION] ${phone} -> ${message}  (provider: ${provider})`);
  }

  try {
    if (provider === "msg91") {
      const { MSG91_AUTH_KEY, MSG91_CONFIRMATION_TEMPLATE_ID } = process.env;
      if (!MSG91_AUTH_KEY || !MSG91_CONFIRMATION_TEMPLATE_ID) {
        console.error(
          "Booking confirmation SMS skipped: MSG91_CONFIRMATION_TEMPLATE_ID isn't set in .env (needs its own DLT-approved template, separate from MSG91_TEMPLATE_ID used for OTPs)"
        );
        return;
      }
      const digits = phone.replace(/\D/g, "");
      const mobile = digits.length === 10 ? `91${digits}` : digits;

      const res = await fetch("https://control.msg91.com/api/v5/flow/", {
        method: "POST",
        headers: { authkey: MSG91_AUTH_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          template_id: MSG91_CONFIRMATION_TEMPLATE_ID,
          short_url: "0",
          // Variable names must match whatever placeholders the approved
          // template actually uses — these four are a reasonable default,
          // adjust to match your template if it names them differently.
          recipients: [{ mobiles: mobile, CODE: code, DOCTOR: doctorName, DATE: dateLabel, TIME: time }],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.type === "error") {
        console.error(`MSG91 booking confirmation send failed: ${data.message || res.statusText || "unknown error"}`);
      }
      return;
    }

    if (provider === "twilio") {
      const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER } = process.env;
      if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM_NUMBER) {
        console.error("Booking confirmation SMS skipped: Twilio env vars aren't set in .env");
        return;
      }
      const { default: Twilio } = await import("twilio");
      const client = Twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
      await client.messages.create({ to: phone, from: TWILIO_FROM_NUMBER, body: message });
    }
  } catch (err) {
    console.error("Booking confirmation SMS failed to send:", err.message);
  }
}
