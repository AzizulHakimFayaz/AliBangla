import crypto from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import {
  facebookConnections,
  facebookImportedPosts,
  productPriceTiers,
  products,
  sellerProfiles,
} from '../db/schema.js';
import { env } from '../config/env.js';
import { newId, slugify } from '../lib/ids.js';
import { HttpError } from '../middleware/errorHandler.js';

const BDT_PER_USD = 120;
const GRAPH_BASE = 'https://graph.facebook.com/v21.0';

function getAesKey(): Buffer {
  return crypto.createHash('sha256').update(env.META_TOKEN_ENCRYPTION_KEY).digest();
}

export function encryptToken(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getAesKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
}

export function decryptToken(payload: string): string {
  const [ivHex, tagHex, dataHex] = payload.split(':');
  const decipher = crypto.createDecipheriv('aes-256-gcm', getAesKey(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]).toString('utf8');
}

export function buildFacebookOAuthUrl(sellerId: string): string {
  if (!env.META_APP_ID || !env.META_APP_SECRET) {
    throw new HttpError(
      501,
      'META_APP_ID and META_APP_SECRET are not configured yet in backend/.env'
    );
  }
  const exp = Math.floor(Date.now() / 1000) + 600;
  const sig = crypto
    .createHmac('sha256', env.FILE_SIGNING_SECRET)
    .update(`${sellerId}:${exp}`)
    .digest('hex');
  const state = Buffer.from(JSON.stringify({ sellerId, exp, sig })).toString('base64url');

  const params = new URLSearchParams({
    client_id: env.META_APP_ID,
    redirect_uri: env.META_OAUTH_REDIRECT_URI,
    scope: 'pages_show_list,pages_read_engagement',
    response_type: 'code',
    state,
  });
  return `https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`;
}

export function verifyOAuthState(stateRaw: string): string {
  const parsed = JSON.parse(Buffer.from(stateRaw, 'base64url').toString('utf8'));
  const { sellerId, exp, sig } = parsed;
  if (!sellerId || !exp || exp < Math.floor(Date.now() / 1000)) {
    throw new HttpError(400, 'Expired OAuth state');
  }
  const expected = crypto
    .createHmac('sha256', env.FILE_SIGNING_SECRET)
    .update(`${sellerId}:${exp}`)
    .digest('hex');
  if (sig !== expected) throw new HttpError(400, 'Invalid OAuth state');
  return String(sellerId);
}

/** Detects whether a Facebook Page post is a product/wholesale sales post vs. a general announcement */
export function extractSalesPost(message: string, imageUrls: string[]) {
  const clean = message.replace(/[🔥✅✨💯👉📩📞🎉❤️]/g, '').replace(/\s+/g, ' ').trim();
  const lower = clean.toLowerCase();

  const salesSignals = [
    /\d+\s*(?:tk|taka|bdt|৳|\$)/i,
    /\b(?:price|rate|wholesale|bulk|moq|export|order|inbox|whatsapp|sample|fob|exw|pcs|pieces|gsm|leather|jute|hoodie|bag|mug|ceramic|wallet|basket|tote|lamp|t-?shirt)\b/i,
  ];
  const nonSalesNoise = /\b(?:eid\s*mubarak|happy\s*new\s*year|closed\s*today|holiday\s*notice|thank\s*you\s*for\s*\d+k)\b/i;
  const matchedSignals = salesSignals.filter((r) => r.test(clean)).length;
  const isSalesPost = matchedSignals >= 1 && !nonSalesNoise.test(lower) && clean.length >= 20;

  let categorySlug = 'leather-goods';
  if (/jute|seagrass|hogla|eco\s*bag|tote/.test(lower)) categorySlug = 'jute-eco';
  else if (/hoodie|t-?shirt|tee|cotton|knit|apparel|garment|fleece|gsm/.test(lower))
    categorySlug = 'knitwear-apparel';
  else if (/ceramic|mug|stoneware|terracotta|vase|pottery|clay/.test(lower))
    categorySlug = 'ceramics';
  else if (/bamboo|cane|rattan|lamp|handicraft|basket|decor/.test(lower))
    categorySlug = 'handicrafts';

  const moqMatch = lower.match(/(?:moq|minimum\s*order|min)\s*[:\-]?\s*(\d{2,5})/);
  const moq = moqMatch ? Math.max(10, Number(moqMatch[1])) : 50;

  let baseUsd = 16.0;
  const usdMatch = clean.match(/\$\s*(\d+(?:\.\d{1,2})?)/);
  const bdtMatch = lower.match(/(\d{3,6})\s*(?:tk|taka|bdt|৳)/);
  if (usdMatch) baseUsd = Math.max(1, Number(usdMatch[1]));
  else if (bdtMatch) baseUsd = Math.max(1.5, Number((Number(bdtMatch[1]) / BDT_PER_USD).toFixed(2)));

  const materialList: string[] = [];
  if (/leather|cowhide|buffalo/.test(lower)) materialList.push('Full-grain leather');
  if (/cotton|fleece|gsm/.test(lower)) materialList.push('Combed organic cotton');
  if (/jute/.test(lower)) materialList.push('Natural Bangladeshi jute');
  if (/ceramic|stoneware|terracotta/.test(lower)) materialList.push('High-fired stoneware clay');
  if (/bamboo|cane|rattan/.test(lower)) materialList.push('Natural bamboo & cane');

  const firstLine = clean.split(/[.!\n]/)[0]?.trim() || 'Wholesale Export Product';
  const title = firstLine.replace(/^export quality\s*/i, '').slice(0, 120);

  return {
    isSalesPost,
    title: title.charAt(0).toUpperCase() + title.slice(1),
    categorySlug,
    materials: materialList.join(', ') || 'Export-grade Bangladeshi materials',
    description: clean,
    moq,
    priceBasis: /exw/i.test(lower) ? ('EXW' as const) : ('FOB' as const),
    leadTimeDays: /ready\s*stock|ready\s*to\s*ship|in\s*stock/i.test(lower) ? 7 : 21,
    orderMode: /ready\s*stock|ready\s*to\s*ship|in\s*stock/i.test(lower)
      ? ('ready_to_ship' as const)
      : ('made_to_order' as const),
    sampleAvailable: /sample/i.test(lower),
    customBranding: /custom|logo|brand|oem|label|embroidery|deboss/i.test(lower),
    detectedBdt: bdtMatch ? Number(bdtMatch[1]) : null,
    imageCount: imageUrls.length,
    priceTiers: [
      { minQty: moq, maxQty: moq * 3 - 1, unitPriceUsd: Number(baseUsd.toFixed(2)) },
      { minQty: moq * 3, maxQty: moq * 10 - 1, unitPriceUsd: Number((baseUsd * 0.9).toFixed(2)) },
      { minQty: moq * 10, maxQty: null, unitPriceUsd: Number((baseUsd * 0.82).toFixed(2)) },
    ],
  };
}

export async function handleOAuthCallback(code: string, stateRaw: string) {
  const sellerId = verifyOAuthState(stateRaw);

  const tokenParams = new URLSearchParams({
    client_id: env.META_APP_ID,
    client_secret: env.META_APP_SECRET,
    redirect_uri: env.META_OAUTH_REDIRECT_URI,
    code,
  });
  const tokenRes = await fetch(`${GRAPH_BASE}/oauth/access_token?${tokenParams.toString()}`);
  const tokenData: any = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new HttpError(400, tokenData?.error?.message || 'Facebook OAuth exchange failed');
  }

  // Exchange for long-lived user token, then retrieve the seller's Page token
  const pagesRes = await fetch(
    `${GRAPH_BASE}/me/accounts?fields=id,name,access_token&access_token=${encodeURIComponent(tokenData.access_token)}`
  );
  const pagesData: any = await pagesRes.json();
  const page = pagesData?.data?.[0];
  if (!page?.id || !page?.access_token) {
    throw new HttpError(400, 'No Facebook Page found on this account');
  }

  const encrypted = encryptToken(page.access_token);
  await db
    .insert(facebookConnections)
    .values({
      id: newId(),
      sellerId,
      pageId: String(page.id),
      pageName: String(page.name || 'Facebook Page'),
      pageAccessTokenEnc: encrypted,
      autoSyncEnabled: 1,
    })
    .onDuplicateKeyUpdate({
      set: {
        pageId: String(page.id),
        pageName: String(page.name || 'Facebook Page'),
        pageAccessTokenEnc: encrypted,
        autoSyncEnabled: 1,
      },
    });

  await syncConnectedPagePosts(sellerId);
  return { sellerId, pageName: page.name };
}

export async function syncConnectedPagePosts(sellerId: string) {
  const [conn] = await db
    .select()
    .from(facebookConnections)
    .where(eq(facebookConnections.sellerId, sellerId))
    .limit(1);
  if (!conn) throw new HttpError(404, 'No connected Facebook Page found');

  const pageToken = decryptToken(conn.pageAccessTokenEnc);
  const url = `${GRAPH_BASE}/${conn.pageId}/posts?fields=id,message,created_time,attachments{media,subattachments}&limit=25&access_token=${encodeURIComponent(pageToken)}`;
  const res = await fetch(url);
  const json: any = await res.json();
  if (!res.ok) throw new HttpError(502, json?.error?.message || 'Failed to read Facebook Page posts');

  const posts: any[] = Array.isArray(json.data) ? json.data : [];
  let detectedCount = 0;

  for (const post of posts) {
    const msg = String(post.message || '').trim();
    if (!msg) continue;

    const imageUrls: string[] = [];
    const attachments = post.attachments?.data ?? [];
    for (const att of attachments) {
      if (att.media?.image?.src) imageUrls.push(att.media.image.src);
      for (const sub of att.subattachments?.data ?? []) {
        if (sub.media?.image?.src) imageUrls.push(sub.media.image.src);
      }
    }

    const extracted = extractSalesPost(msg, imageUrls);
    if (!extracted.isSalesPost) continue;
    detectedCount++;

    await db
      .insert(facebookImportedPosts)
      .values({
        id: newId(),
        sellerId,
        fbPostId: String(post.id),
        rawMessage: msg,
        rawImageUrls: imageUrls,
        extractedData: JSON.stringify(extracted),
        status: 'detected',
        postedAt: post.created_time ? new Date(post.created_time) : null,
      })
      .onDuplicateKeyUpdate({
        set: { rawMessage: msg, rawImageUrls: imageUrls },
      });
  }

  await db
    .update(facebookConnections)
    .set({ lastSyncedAt: new Date() })
    .where(eq(facebookConnections.id, conn.id));

  return { scanned: posts.length, detectedSalesPosts: detectedCount };
}

export async function importDetectedPostToProduct(sellerId: string, importedPostId: string) {
  const [seller] = await db
    .select()
    .from(sellerProfiles)
    .where(eq(sellerProfiles.id, sellerId))
    .limit(1);
  if (!seller) throw new HttpError(404, 'Seller profile not found');

  const [post] = await db
    .select()
    .from(facebookImportedPosts)
    .where(and(eq(facebookImportedPosts.id, importedPostId), eq(facebookImportedPosts.sellerId, sellerId)))
    .limit(1);
  if (!post) throw new HttpError(404, 'Imported Facebook post not found');

  const data = JSON.parse(post.extractedData);
  const productId = newId();
  const prices = data.priceTiers.map((t: any) => Number(t.unitPriceUsd));
  const minPrice = Math.min(...prices).toFixed(2);
  const maxPrice = Math.max(...prices).toFixed(2);

  await db.transaction(async (tx) => {
    await tx.insert(products).values({
      id: productId,
      sellerId,
      title: data.title,
      slug: slugify(data.title),
      categorySlug: data.categorySlug,
      description: data.description,
      materials: data.materials,
      moq: data.moq,
      minPriceUsd: minPrice,
      maxPriceUsd: maxPrice,
      priceBasis: data.priceBasis || 'FOB',
      leadTimeDays: data.leadTimeDays || 21,
      sampleAvailable: data.sampleAvailable ? 1 : 0,
      customBranding: data.customBranding ? 1 : 0,
      orderMode: data.orderMode || 'made_to_order',
      images: post.rawImageUrls,
      status: seller.verificationLevel >= 1 ? 'active' : 'draft',
    });

    for (const tier of data.priceTiers) {
      await tx.insert(productPriceTiers).values({
        id: newId(),
        productId,
        minQty: tier.minQty,
        maxQty: tier.maxQty,
        unitPriceUsd: Number(tier.unitPriceUsd).toFixed(2),
      });
    }

    await tx
      .update(facebookImportedPosts)
      .set({ status: 'imported', productId })
      .where(eq(facebookImportedPosts.id, post.id));
  });

  return { productId, status: seller.verificationLevel >= 1 ? 'active' : 'draft' };
}

export async function getSellerFacebookState(sellerId: string) {
  const [conn] = await db
    .select()
    .from(facebookConnections)
    .where(eq(facebookConnections.sellerId, sellerId))
    .limit(1);
  const posts = await db
    .select()
    .from(facebookImportedPosts)
    .where(eq(facebookImportedPosts.sellerId, sellerId))
    .orderBy(desc(facebookImportedPosts.postedAt));

  return {
    configured: Boolean(env.META_APP_ID && env.META_APP_SECRET),
    connection: conn
      ? {
          pageId: conn.pageId,
          pageName: conn.pageName,
          autoSyncEnabled: Boolean(conn.autoSyncEnabled),
          lastSyncedAt: conn.lastSyncedAt,
        }
      : null,
    posts: posts.map((p) => ({
      ...p,
      extractedData: JSON.parse(p.extractedData),
    })),
  };
}
