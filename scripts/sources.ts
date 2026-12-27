/** Where new photos come from: free, official APIs that say which photos are CC0. */

/** A photo we're allowed to use, before anyone looked at it. */
export type Candidate = {
  title: string;
  creator: string;
  sourceUrl: string;
  /** A small version, to look at. */
  previewUrl: string;
  /** The version our own sizes are made from. */
  imageUrl: string;
  /** The size of that version, in pixels. */
  width: number;
  height: number;
  /** Finds a page that proves the license, for a source where that isn't certain. Null if there is none. */
  findProof?: () => Promise<string | null>;
};

const PER_PAGE = 10;

type Source = {
  /** Gives page 0, 1, 2 and so on, of 10 photos. An empty list means we've seen everything. */
  getPage: (page: number) => Promise<Candidate[]>;
  pagesPerNight: number;
};
export const SOURCES: Record<string, Source> = {
  unsplash: { getPage: unsplash, pagesPerNight: 2 },
  cleveland: { getPage: cleveland, pagesPerNight: 1 },
  chicago: { getPage: chicago, pagesPerNight: 1 },
};

/**
 * Modern photos from Unsplash, saved on Wikimedia Commons: about 31,000, and its search shows
 * the first 10,000. They are only CC0 if they were on Unsplash before 5 June 2017, so we need proof.
 */
async function unsplash(page: number): Promise<Candidate[]> {
  const skip = spread(page, 10_000);
  if (skip === null) return [];

  const { query } = await getJson(
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2" +
      `&generator=search&gsrnamespace=6&gsrlimit=${PER_PAGE}&gsroffset=${skip}&gsrsort=create_timestamp_asc` +
      `&gsrsearch=${encodeURIComponent('incategory:"Images from Unsplash" incategory:"CC-Zero"')}` +
      "&prop=imageinfo&iiprop=size|url|extmetadata&iiurlwidth=960",
  );
  return query.pages.flatMap((file: any) => {
    const image = file.imageinfo[0];
    const about = image.extmetadata;
    const photoPage = about.Credit?.value.match(/https:\/\/unsplash\.com\/photos\/[\w-]+/)?.[0];
    if (!photoPage || !about.LicenseUrl?.value.includes("/publicdomain/zero/1.0/") || image.width < 1920) return [];
    const preview = image.thumburl.split("?")[0];
    return {
      title: file.title.replace(/^File:/, "").replace(/( \(Unsplash[^)]*\))?\.\w+$/, ""),
      creator: about.Artist?.value.replace(/<.*$/s, "").trim() || "Unknown", // the rest is a link
      sourceUrl: image.descriptionurl,
      previewUrl: preview,
      imageUrl: preview.replace("/960px-", "/1920px-"),
      width: 1920,
      height: Math.round((1920 * image.height) / image.width),
      findProof: () => findOldCopy(photoPage),
    };
  });
}

/** The Internet Archive's copy of a page from before Unsplash changed its license. */
async function findOldCopy(page: string): Promise<string | null> {
  const copies = await getJson(
    `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(page)}&to=20170604&filter=statuscode:200&limit=1&output=json`,
  );
  const [, copy] = copies as string[][]; // the first row has the column names
  return copy ? `https://web.archive.org/web/${copy[1]}/${page}` : null;
}

/** Cleveland Museum of Art: about 1,000 CC0 photographs, mostly from before 1900. */
async function cleveland(page: number): Promise<Candidate[]> {
  const search = "https://openaccess-api.clevelandart.org/api/artworks/?type=Photograph&cc0=1&has_image=1";
  const { info } = await getJson(`${search}&limit=1&fields=id`);
  const skip = spread(page, info.total);
  if (skip === null) return [];

  const { data } = await getJson(`${search}&limit=${PER_PAGE}&skip=${skip}&fields=title,creators,url,images,share_license_status`);
  return data
    .filter((art: any) => art.share_license_status === "CC0" && art.images?.web && art.images.print)
    .map((art: any) => ({
      title: art.title,
      creator: art.creators[0]?.description.replace(/\s*\(.*$/, "") || "Unknown", // without "(French, 1857-1927)"
      sourceUrl: art.url,
      previewUrl: art.images.web.url,
      imageUrl: art.images.print.url,
      width: Number(art.images.print.width),
      height: Number(art.images.print.height),
    }));
}

/** Art Institute of Chicago: about 470 public domain photographs from 1900 or later. */
async function chicago(page: number): Promise<Candidate[]> {
  const search =
    "https://api.artic.edu/api/v1/artworks/search?query[bool][must][0][term][is_public_domain]=true" +
    "&query[bool][must][1][term][artwork_type_id]=2&query[bool][must][2][range][date_start][gte]=1900&sort[id][order]=asc";
  const { pagination } = await getJson(`${search}&limit=1&fields=id`);
  const skip = spread(page, pagination.total);
  if (skip === null) return [];

  const { data } = await getJson(
    `${search}&limit=${PER_PAGE}&page=${skip / PER_PAGE + 1}&fields=id,title,artist_title,image_id,thumbnail,is_public_domain`,
  );
  return data
    .filter((art: any) => art.is_public_domain && art.image_id && art.thumbnail)
    .map((art: any) => ({
      title: art.title,
      creator: art.artist_title || "Unknown",
      sourceUrl: `https://www.artic.edu/artworks/${art.id}`,
      previewUrl: `https://www.artic.edu/iiif/2/${art.image_id}/full/843,/0/default.jpg`,
      imageUrl: `https://www.artic.edu/iiif/2/${art.image_id}/full/${art.thumbnail.width},/0/default.jpg`,
      width: art.thumbnail.width,
      height: art.thumbnail.height,
    }));
}

/**
 * Museums list photos of one series together. So we don't go page by page, but jump through
 * the list, and still see every page once. Returns how many photos to skip, or null at the end.
 */
export function spread(page: number, total: number): number | null {
  const pages = Math.ceil(total / PER_PAGE);
  if (page >= pages) return null;
  let jump = Math.max(1, Math.floor(pages * 0.38));
  while (sharedDivisor(jump, pages) !== 1) jump++; // otherwise we'd come back to the same pages too soon
  return ((page * jump) % pages) * PER_PAGE;
}

function sharedDivisor(a: number, b: number): number {
  return b === 0 ? a : sharedDivisor(b, a % b);
}

export async function download(url: string): Promise<Response> {
  const response = await fetch(url, { headers: { "User-Agent": "photo-import/1.0" } });
  if (!response.ok) {
    const retry = response.headers.get("Retry-After");
    throw new Error(`${url} answered ${response.status}${retry ? `, try again after ${retry} seconds` : ""}`);
  }
  return response;
}

async function getJson(url: string): Promise<any> {
  return (await download(url)).json();
}
