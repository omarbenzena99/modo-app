import { mkdir, copyFile, cp, writeFile } from 'node:fs/promises';

await mkdir('out/assets', { recursive: true });
await Promise.all([
  copyFile('index.html', 'out/index.html'),
  copyFile('styles.css', 'out/styles.css'),
  copyFile('app.js', 'out/app.js')
]);
await cp('assets', 'out/assets', { recursive: true });

// Cache product photography during the Vercel build so the deployed site
// never depends on third-party image servers at page-view time.
const productImages = [
  {
    file: 'product-headphones.jpg',
    url: 'https://pcdiga-prod.eu.saleor.cloud/media/thumbnails/products/P044643_4402f3bd_thumbnail_1024.jpg'
  },
  {
    file: 'product-espresso.jpg',
    url: 'https://static.ee.ge/Elite/7a82c399-710a-4a0f-953e-f0437826ead4_Thumb.jpeg'
  },
  {
    file: 'product-sneakers.jpg',
    url: 'https://assets.adidas.com/images/w_500%2Cf_auto%2Cq_auto/74b3737efccd4b8389b9a55d013fae5d_9366/Stan_Smith_Schuh_Weiss_S75104_02_standard_hover.jpg'
  },
  {
    file: 'product-laptop.jpg',
    url: 'https://static-media.laptopoutlet.co.uk/catalog/product/4/b/4b6ae97c154e8e66c9cd9d6039d2e7a3.jpg'
  }
];

const retailerImages = [
  { file: 'retailer-amazon.svg', url: 'https://upload.wikimedia.org/wikipedia/commons/0/06/Amazon_2024.svg' },
  { file: 'retailer-mediamarkt.svg', url: 'https://upload.wikimedia.org/wikipedia/commons/f/f0/Media_Markt_logo.svg' },
  { file: 'retailer-saturn.svg', url: 'https://upload.wikimedia.org/wikipedia/commons/c/c3/Saturn-Logo.svg' },
  { file: 'retailer-otto.svg', url: 'https://upload.wikimedia.org/wikipedia/commons/a/ad/Otto_GmbH_logo.svg' },
  { file: 'retailer-ebay.svg', url: 'https://upload.wikimedia.org/wikipedia/commons/1/1b/EBay_logo.svg' },
  { file: 'retailer-zalando.svg', url: 'https://upload.wikimedia.org/wikipedia/commons/6/62/Zalando_Logo_2024.svg' },
  { file: 'retailer-ikea.svg', url: 'https://upload.wikimedia.org/wikipedia/commons/5/52/Ikea-yellow.svg' }
];

async function cacheProductImage({ file, url }) {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; MODOAssetBuilder/1.0)',
        'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
      },
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.toLowerCase().startsWith('image/')) {
      throw new Error(`unexpected content type: ${contentType || 'unknown'}`);
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length < 1500) throw new Error('image response was unexpectedly small');
    await writeFile(`out/assets/${file}`, bytes);
    console.log(`Cached ${file} (${bytes.length} bytes)`);
  } catch (error) {
    // Local SVG fallbacks exist for each product and retailer logo.
    console.warn(`Could not cache ${file}; local SVG fallback will be used: ${error.message}`);
  }
}

await Promise.all([...productImages, ...retailerImages].map(cacheProductImage));
console.log('MODO static site built in ./out');
