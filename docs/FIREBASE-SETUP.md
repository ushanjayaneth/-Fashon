# Connect Saluwa Fashon to Firebase

The shop's database origin is `https://saluwa-fashon-default-rtdb.firebaseio.com/`. The browser communicates with the same-site `/api/cloud` route. The server uses Firebase Admin SDK. Keep the database rules in `firebase/database.rules.json`, which deny direct public access.

## Trusted Windows workstation

Keep the Admin service-account JSON outside the repository. Use `.env.example` as a template for an ignored `.env`. Set the database origin and `FIREBASE_SERVICE_ACCOUNT_PATH` to the private local JSON path. Set `CLOUD_TENANT_ID=saluwa-fashon`, use independently generated staff and admin PIN hashes, and set a private random session secret.

Run `npm run build` and `npm start` on the same machine. Set `VITE_ENABLE_CLOUD=true` when building the shared workspace. Open `/api/cloud?action=status` on the same application host to check only whether the configuration is present.

## Hosting with a Node API

Import this repository into a separate Vercel project and use the included `vercel.json`. Add the following Production environment variables before building:

| Name | Value |
| --- | --- |
| `VITE_ENABLE_CLOUD` | `true` |
| `FIREBASE_DATABASE_URL` | Saluwa's Realtime Database origin |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Saluwa Admin service-account JSON, stored privately by the host |
| `CLOUD_TENANT_ID` | `saluwa-fashon` |
| `CLOUD_POS_PIN_HASH` | Salted staff PIN hash |
| `CLOUD_ADMIN_PIN_HASH` | Separate salted admin PIN hash |
| `CLOUD_SESSION_SECRET` | Private random session secret |

The optional `scripts/create-cloud-config.mjs` helper creates ignored, private provisioning files. Keep the local and hosted staff PINs consistent when migrating, and record the admin unlock separately. No credential belongs in the GitHub repository or browser bundle.

New shared shops start empty. To move an existing offline shop, export an encrypted backup and follow the setup and migration prompts before creating a second independent shop. Test a sale and sync on an isolated test workspace. Confirm the second device receives the bill once and that stock matches. Keep encrypted backups for records that have yet to sync.
