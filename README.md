# MODO — Smarter shopping, all in one place

This branch rebuilds the MODO public homepage around the supplied visual reference.

## Design direction
The homepage follows the supplied reference: pink hero with product montage, retailer strip, five feature tiles, lime lifestyle section, savings carousel, mobile-app banner and dark footer. Responsive layouts are included for smaller screens.

## Prototype areas
- Shop: product search and external shopping search
- Compare: manually record offers and compare item plus delivery totals
- Deals: manually record current and target prices
- Money: monthly budget and subscriptions
- Owned: product collection, warranty dates and document/repair links
- Shop together: local shopping lists
- Profile details and all saved records stay in this browser using local storage

## Run
Node.js 20+:
```bash
npm run build
```

The generated static site is in `out/`.

## Integration limits
Retailer catalogues, live prices, automatic deal alerts, cloud accounts, group sharing, mobile app publishing, AI answers, bank/payment integrations and verified spare-part compatibility are not connected in this prototype. Search buttons open external shopping results; tracked prices and product details are entered manually.
