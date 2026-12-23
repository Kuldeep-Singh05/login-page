import nodemailer from "nodemailer";
import { env } from "../config/env.js";

let transporterPromise;

function smtpConfigured() {
  return Boolean(env.smtpHost && env.smtpUser && env.smtpPass);
}

function smsConfigured() {
  return Boolean(env.twilioAccountSid && env.twilioAuthToken && env.twilioFrom);
}

async function getMailer() {
  if (!transporterPromise) {
    transporterPromise = (async () => {
      if (smtpConfigured()) {
        return {
          mode: "smtp",
          transporter: nodemailer.createTransport({
            host: env.smtpHost,
            port: env.smtpPort,
            secure: env.smtpPort === 465,
            auth: {
              user: env.smtpUser,
              pass: env.smtpPass,
            },
          }),
        };
      }

      const testAccount = await nodemailer.createTestAccount();
      return {
        mode: "ethereal",
        transporter: nodemailer.createTransport({
          host: testAccount.smtp.host,
          port: testAccount.smtp.port,
          secure: testAccount.smtp.secure,
          auth: {
            user: testAccount.user,
            pass: testAccount.pass,
          },
        }),
      };
    })();
  }

  return transporterPromise;
}

function otpEmailHtml({ otp, purpose }) {
  const title = purpose === "register" ? "Verify your NEXORA account" : "Reset your NEXORA password";

  return `
    <div style="font-family:Segoe UI,sans-serif;background:#0b1220;padding:24px;color:#101828;">
      <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:24px;">
        <p style="margin:0 0 8px;color:#3b5bdb;font-weight:700;">NEXORA</p>
        <h1 style="margin:0 0 12px;font-size:22px;">${title}</h1>
        <p style="margin:0 0 16px;color:#667085;">Use this OTP within 5 minutes.</p>
        <p style="margin:0;font-size:28px;letter-spacing:6px;font-weight:700;">${otp}</p>
      </div>
    </div>
  `;
}

async function sendEmailOtp({ to, otp, purpose }) {
  const mailer = await getMailer();
  const info = await mailer.transporter.sendMail({
    from: env.smtpFrom,
    to,
    subject: purpose === "register" ? "Your NEXORA registration OTP" : "Your NEXORA password OTP",
    text: `Your NEXORA OTP is ${otp}. It expires in 5 minutes.`,
    html: otpEmailHtml({ otp, purpose }),
  });

  return {
    delivered: true,
    channel: "email",
    destination: to,
    previewUrl: mailer.mode === "ethereal" ? nodemailer.getTestMessageUrl(info) || "" : "",
    mode: mailer.mode,
  };
}

async function sendSmsOtp({ to, otp }) {
  const body = new URLSearchParams({
    To: `+91${to}`,
    From: env.twilioFrom,
    Body: `Your NEXORA OTP is ${otp}. It expires in 5 minutes.`,
  });

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${env.twilioAccountSid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${env.twilioAccountSid}:${env.twilioAuthToken}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || "Could not send SMS OTP.");
  }

  return {
    delivered: true,
    channel: "phone",
    destination: to,
    previewUrl: "",
    mode: "twilio",
  };
}

export async function deliverOtp({ channel, email, phone, otp, purpose }) {
  if (channel === "phone" && smsConfigured()) {
    return sendSmsOtp({ to: phone, otp });
  }

  if (channel === "phone" && !smsConfigured()) {
    const result = await sendEmailOtp({ to: email, otp, purpose });
    return {
      ...result,
      fallbackFrom: "phone",
    };
  }

  return sendEmailOtp({ to: email, otp, purpose });
}

export function deliveryMessage(result) {
  if (result.mode === "twilio") {
    return "OTP sent to your phone number.";
  }

  if (result.fallbackFrom === "phone") {
    return "SMS is not configured, so the OTP was sent to your email.";
  }

  if (result.mode === "ethereal") {
    return "OTP sent. Open the email preview to see the code.";
  }

  return "OTP sent to your email.";
}
