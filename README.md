# FLASHXHEALTH
# FlashXHealth

An emergency medical ID card for India. The card has an NFC chip and a QR code. Tap or scan it and a web page opens with the holder's blood group, allergies, medicines and emergency contact. Nothing to install.

Live site: https://flashxhealth.com

## How it works

The emergency details are open to anyone who taps or scans the card, so a stranger can help. Other records sit behind a 4-digit PIN.

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4 and Supabase.

## Running it

You need the full source (`src` and `public`), not only the config files.

    npm ci
    cp .env.example .env.local
    npm run dev

Then open http://localhost:3000.

## Environment variables

| Name | Used for |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project address |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public key |
| `ADMIN_USERNAME` | Admin login |
| `ADMIN_PASSWORD` | Admin login |
| `ADMIN_SESSION_SECRET` | Signs admin sessions |

Without the Supabase values the app runs in demo mode with sample profiles. Never commit `.env.local`.

## Other commands

    npm run lint
    npm run build
    npm start

## Note

The card is an aid for first responders, not a medical record they can rely on by itself. The details are entered by the card holder.
