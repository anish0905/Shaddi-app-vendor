import { getApps, initializeApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { firebaseConfig, isFirebaseConfigured } from "../config/env";

export { isFirebaseConfigured };

let authInstance: Auth | null = null;

export function getFirebaseAuth(): Auth {
  if (!authInstance) {
    const app = getApps()[0] ?? initializeApp({ ...firebaseConfig });
    authInstance = getAuth(app);
  }
  return authInstance;
}

/**
 * Indian mobile normalization matching web-vender PhoneLoginForm.tsx.
 * Accepts "98765 43210", "+919876543210", "919876543210", "09876543210".
 * Returns E.164 (+91XXXXXXXXXX) or null.
 */
export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/[\s-]/g, "");
  let local = digits;
  if (digits.startsWith("+91")) local = digits.slice(3);
  else if (digits.startsWith("91") && digits.length === 12) local = digits.slice(2);
  else if (digits.startsWith("0") && digits.length === 11) local = digits.slice(1);
  if (!/^[6-9]\d{9}$/.test(local)) return null;
  return `+91${local}`;
}

export function phoneError(raw: string): string {
  const digits = raw.replace(/[\s-+]/g, "");
  if (digits.length === 0) return "Please enter your mobile number.";
  if (normalizeIndianPhone(raw)) return "";
  if (/^\d{10}$/.test(digits)) {
    return "Mobile number must start with 6, 7, 8, or 9.";
  }
  return "Mobile number must be exactly 10 digits (e.g. 98765 43210).";
}

export function mapFirebaseOtpError(error: unknown): string {
  const code = (error as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/billing-not-enabled":
      return "SMS authentication requires an active Firebase Blaze billing plan.";
    case "auth/operation-not-allowed":
      return "Phone sign-in provider is not enabled in the Firebase console.";
    case "auth/too-many-requests":
      return "Too many OTP attempts. Please wait a few minutes before retrying.";
    case "auth/quota-exceeded":
      return "Daily SMS quota exceeded. Please try again tomorrow.";
    case "auth/invalid-app-credential":
    case "auth/captcha-check-failed":
      return "reCAPTCHA verification failed. Please refresh the page and try again.";
    case "auth/firebase-app-check-token-is-invalid":
      return "App Check token is invalid — check Firebase App Check settings.";
    case "auth/network-request-failed":
      return "Network error — please check your internet connection and try again.";
    case "auth/invalid-verification-code":
      return "Invalid OTP code. Please check the 6-digit SMS code and retry.";
    case "auth/code-expired":
      return "OTP expired. Please request a new OTP.";
    default: {
      const msg = error instanceof Error ? error.message : "";
      return msg || `Unable to send OTP${code ? ` (${code})` : ""}. Please verify your number.`;
    }
  }
}

const FIREBASE_CDN = "https://www.gstatic.com/firebasejs/10.12.5";

export type CaptchaResult =
  | { type: "verificationId"; verificationId: string }
  | { type: "error"; message: string };

/**
 * HTML loaded inside WebView on Android/iOS so Firebase reCAPTCHA gets
 * a real DOM + https://{authDomain} origin (matching sibling app/).
 */
export function buildCaptchaHtml(
  config: Record<string, string>,
  phoneNumber: string,
): string {
  const configJson = JSON.stringify(config);
  const phoneJson = JSON.stringify(phoneNumber);

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<script src="${FIREBASE_CDN}/firebase-app-compat.js"></script>
<script src="${FIREBASE_CDN}/firebase-auth-compat.js"></script>
<style>
  html, body { margin:0; padding:0; height:100%; background:transparent; }
  body { display:flex; flex-direction:column; align-items:center; justify-content:center;
         font-family:-apple-system, Roboto, sans-serif; color:#4B5563; }
  .spinner { width:28px; height:28px; border:3px solid #E5E7EB; border-top-color:#4F46E5;
             border-radius:50%; animation:spin 0.8s linear infinite; margin-bottom:12px; }
  @keyframes spin { to { transform:rotate(360deg); } }
  #recaptcha-container { position:absolute; top:-9999px; left:-9999px; }
</style>
</head>
<body>
  <div class="spinner"></div>
  <div id="status" style="font-size:14px; text-align:center; padding:0 16px;">
    Verifying securely…
  </div>
  <div id="recaptcha-container"></div>
  <script>
    function post(msg) {
      try { window.ReactNativeWebView.postMessage(JSON.stringify(msg)); } catch (e) {}
    }
    function fail(message) {
      var el = document.getElementById('status');
      if (el) el.textContent = message;
      post({ type: 'error', message: message });
    }
    try {
      var config = ${configJson};
      var phone = ${phoneJson};
      if (!config.apiKey || !config.appId) {
        fail('Firebase config missing in app-vendor/.env');
      } else if (typeof firebase === 'undefined') {
        fail('Could not load Firebase scripts — check internet connection.');
      } else {
        firebase.initializeApp(config);
        var verifier = new firebase.auth.RecaptchaVerifier('recaptcha-container', { size: 'invisible' });
        firebase.auth().signInWithPhoneNumber(phone, verifier).then(function (result) {
          post({ type: 'verificationId', verificationId: result.verificationId });
        }).catch(function (err) {
          fail((err && err.message) ? err.message : 'Unable to send OTP — please retry.');
        });
      }
    } catch (e) {
      fail((e && e.message) ? e.message : String(e));
    }
  </script>
</body>
</html>`;
}
