# GSS Business Hub — Production Deployment Guide

**Global Security Solutions** (gssolutions.co.za)  
Cape Town, South Africa

---

## Project Structure

```
gss-portal/
├── GSS.Portal.html          # Admin dashboard (business hub)
├── GSS.Clientportal.html    # Client-facing portal
├── GSS.Clientportal.css     # Client portal styles
├── email_login.html         # Email/password login page
├── firebase-config.js       # Firebase configuration
├── firestore.rules          # Firestore security rules (deploy via Firebase Console)
└── README.md                # This file
```

## Architecture

- **Frontend**: Vanilla HTML/CSS/JS (no build step required)
- **Backend**: Firebase (Auth + Firestore)
- **Hosting**: Firebase Hosting (recommended) or any static host
- **CDN Dependencies**: Tailwind CSS, Chart.js, FullCalendar, jsPDF, Lucide Icons, Font Awesome

## Firebase Setup

### 1. Enable Services
In Firebase Console → Project `gssolutions-co-za`:
- **Authentication**: Enable Email/Password + Anonymous sign-in
- **Firestore Database**: Create in production mode
- **Hosting**: Set up if using Firebase Hosting

### 2. Deploy Firestore Rules
Copy the contents of `firestore.rules` to Firebase Console → Firestore → Rules → Publish.

### 3. Firestore Indexes
Create these composite indexes (Firestore → Indexes):
- `quotes`: `clientId` ASC, `quoteDate` DESC
- `invoices`: `clientId` ASC, `invoiceDate` DESC
- `invoices`: `createdAt` ASC (for date range queries)
- `expenses`: `date` ASC (for date range queries)
- `activities`: `timestamp` DESC
- `events`: `start` ASC

## Live Deployment

- **Production**: [https://gss-business-hub.vercel.app](https://gss-business-hub.vercel.app)
- **Admin Portal**: [https://gss-business-hub.vercel.app/](https://gss-business-hub.vercel.app/)
- **Client Portal**: [https://gss-business-hub.vercel.app/client](https://gss-business-hub.vercel.app/client)
- **Login**: [https://gss-business-hub.vercel.app/login](https://gss-business-hub.vercel.app/login)
- **GitHub**: [https://github.com/GSSolutions-CPT/gss-business-hub](https://github.com/GSSolutions-CPT/gss-business-hub)

## Deployment

### Option A: Firebase Hosting
```bash
firebase init hosting
# Select project: gssolutions-co-za
# Public directory: gss-portal
# Configure as single-page app: No
firebase deploy --only hosting
```

### Option B: Any Static Host (Netlify, Vercel, etc.)
Deploy the `gss-portal/` directory as-is. No build step needed.

### Option C: Local Testing
Serve with any static server:
```bash
npx serve gss-portal/
# or
python3 -m http.server 8080 --directory gss-portal/
```

## Required Firebase Authentication Setup

In Firebase Console → Authentication → Settings:
1. Add authorized domain (your hosting domain)
2. Under "Sign-in method":
   - Enable **Email/Password**
   - Enable **Anonymous** (for admin portal initial connection)

## Data Model

### Admin Portal (`GSS.Portal.html`)
All data stored under: `artifacts/gss-business-hub/users/{uid}/`

| Collection | Fields |
|---|---|
| `clients` | name, email, phone, address, status, createdAt |
| `quotes` | clientId, quoteDate, items[], subtotal, tax, total, status, createdAt |
| `invoices` | clientId, invoiceDate, dueDate, items[], subtotal, tax, total, status, createdAt |
| `products` | name, price, description, createdAt |
| `expenses` | type, category, amount, date, description, invoiceId, createdAt |
| `activities` | type, message, timestamp, relatedId |
| `events` | title, start, end, allDay, description, color |

### Client Portal (`GSS.Clientportal.html`)
Reads from: `client_data/{uid}/quotes` and `client_data/{uid}/invoices`

## VAT Configuration

South Africa VAT rate: **15%** (hardcoded in both portals as `VAT_RATE = 0.15`)

## Currency

All amounts displayed in **South African Rand (R)**.

## Known Production Considerations

1. **Firestore quotas**: Free tier allows 50K reads/day, 20K writes/day, 20K deletes/day
2. **Anonymous auth**: Admin portal uses anonymous sign-in for initial connection, then switches to email/password for data access. Ensure anonymous auth is enabled.
3. **Offline support**: Both portals show an offline banner when connection is lost. No offline data persistence.
4. **PDF generation**: Uses jsPDF client-side. Large datasets may cause performance issues.
5. **Calendar**: FullCalendar loads events from Firestore. Requires `events` collection to be populated.

## Security Notes

- Firebase API key in `firebase-config.js` is intentionally public (required for Firebase JS SDK)
- All data access is controlled by Firestore Security Rules
- No sensitive data should be stored in client-accessible documents
- Authentication state is managed by Firebase Auth

## Contact

- **Email**: Kyle@GSSolutions.co.za
- **Phone**: 062 955 8559
- **WhatsApp**: +27 62 955 8559
