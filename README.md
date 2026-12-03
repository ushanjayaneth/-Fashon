# සළුව_Fashon

An apparel point of sale with retail and wholesale pricing, separate stock and barcodes for each size and colour, and an installable offline workspace.

## Run locally

Install Node.js 24.14 or newer, then use:

```powershell
npm ci
npm run build
npm start
```

Open http://localhost:3001. Use **Set up this device** for an independent offline workspace and optional sample catalogue. Use the normal sign-in screen once [Firebase](docs/FIREBASE-SETUP.md) is configured for a shared shop. On Windows, **START-SALUWA-POS.cmd** builds and starts the same local server on port 4182.

## Shop workflows

| Area | What you can do |
| --- | --- |
| Point of sale | Search name, SKU, style, size, colour or barcode. Add an exact variant to the cart, switch retail and wholesale prices, apply discounts, hold or resume bills, and print receipts. |
| Products and stock | Maintain a unique SKU and barcode for each sellable variant. Set costs, prices, low-stock thresholds and photos. Receive new stock through Purchases to preserve costs for profit reporting. |
| Sales and returns | View bill history, reprint receipts, record payments and process authorized refunds. |
| Customers and suppliers | Maintain accounts, record sales with part payment and a remaining balance, collect instalments, and record supplier purchases and payments. |
| Cash, staff and reports | Manage shifts, cash drawer movements with reasons, expenses, attendance, advances and payroll. Inspect profit and export reports with the appropriate role. |
| Settings | Change display settings, shortcuts, receipt widths, and compatible printer and scanner connections. Export or restore encrypted backups. |

Each size and colour is its own product record. Give sibling variants the same **Style code**, and give each variant a distinct SKU and barcode so billing and stock movements affect the intended item.

The PWA keeps authorized records on the device and queues supported changes while offline. A new shared-shop device must sign in online first. Install, sign in and let offline setup complete before depending on offline billing. Cash/card records are entered in the POS. External payment terminal authorization depends on the terminal and provider.

See the [cashier quick start](docs/QUICK-START.md), [Firebase setup](docs/FIREBASE-SETUP.md) and [hardware requirements](docs/HARDWARE.md).
