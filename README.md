# MODO — Buy better. Keep longer.

MODO is a shopping and product-ownership workspace. It helps people discover products, organise offers they find, keep a wishlist, and save useful information about products they own.

## Run locally

Requires Node.js 20 or newer.

```bash
npm run build
```

The static site is generated in `out/`. Open `index.html` directly for a quick local preview, or serve the project with a static development server.

## Included prototype workflows

- Product discovery links to Google Shopping, idealo, Amazon Germany, eBay Germany and Geizhals
- Manual offer comparison using item price, delivery, condition, return period and warranty
- Local wishlist with notes, product links and target prices
- Product collection with manuals, warranty dates, repair notes, compatible part notes and repair contacts
- Monthly budget planner
- Basket comparison
- Manual price-target tracker
- Returns and refund organiser
- Subscription cost tracker
- Shopping reminders
- Seller offer-message draft tool
- Shopping lists
- Personal shopping memory and data export/import
- Light and dark appearance modes

## Data and integration status

This is a static, browser-based prototype. Saved information is stored in the browser's local storage. A JSON export/import is provided for backups.

Retailer links open external websites. MODO does not automatically fetch retailer catalogue data, prices, inventory, product reviews, seller quality, returns status or compatibility information. Price-watch entries are manual checks, not background price alerts. Product manual/repair/parts search links are research shortcuts, not verified compatibility results. No real AI, retailer, banking, payment or account integrations are connected in this prototype.

## Build

```bash
npm run build
```
