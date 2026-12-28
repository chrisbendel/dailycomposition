/** Where new photos come from: free, official APIs that say which photos we may use. */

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
  license: string;
  licenseUrl: string;
  /** Finds a page that proves the license, for a source where that isn't certain. Null if there is none. */
  findProof?: () => Promise<string | null>;
};

const PER_PAGE = 10;
const CC0 = { license: "CC0 1.0", licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/" };

type Source = {
  /** Gives page 0, 1, 2 and so on, of 10 photos. An empty list means we've seen everything. */
  getPage: (page: number) => Promise<Candidate[]>;
  pagesPerNight: number;
};
export const SOURCES: Record<string, Source> = {
  unsplash: { getPage: unsplash, pagesPerNight: 2 },
  featured: { getPage: featured, pagesPerNight: 1 },
  farm: { getPage: farm, pagesPerNight: 1 },
  masters: { getPage: masters, pagesPerNight: 1 },
  cleveland: { getPage: cleveland, pagesPerNight: 1 },
};

/**
 * Modern photos from Unsplash, saved on Wikimedia Commons: about 31,000, and its search shows
 * the first 10,000. They are only CC0 if they were on Unsplash before 5 June 2017, so we need proof.
 */
async function unsplash(page: number): Promise<Candidate[]> {
  const files = await searchCommons('incategory:"Images from Unsplash" incategory:"CC-Zero"', 10_000, page);
  return files.flatMap(({ about, ...photo }) => {
    const photoPage = about.Credit?.value.match(/https:\/\/unsplash\.com\/photos\/[\w-]+/)?.[0];
    const license = readLicense(about.LicenseUrl?.value);
    if (!photoPage || license?.licenseUrl !== CC0.licenseUrl) return [];
    return { ...photo, ...license, findProof: () => findOldCopy(photoPage) };
  });
}

/** Photos that people on Wikimedia Commons voted the best of the site, mostly from 2005 or later. */
async function featured(page: number): Promise<Candidate[]> {
  const files = await searchCommons(
    'incategory:"Featured pictures on Wikimedia Commons" incategory:"CC-Zero|CC-BY-4.0|CC-BY-3.0|CC-BY-2.5|CC-BY-2.0" filemime:jpeg',
    2280,
    page,
  );
  return files.flatMap(({ about, ...photo }) => {
    const license = readLicense(about.LicenseUrl?.value);
    // "Restrictions" are other rights, for example of the person in the photo.
    if (!license || about.Restrictions?.value || photo.creator === "Unknown") return [];
    return { ...photo, ...license };
  });
}

/**
 * America from 1935 to 1944, by photographers who worked for the government, like Dorothea Lange.
 * They are from the Library of Congress, but its own search doesn't answer GitHub.
 */
async function farm(page: number): Promise<Candidate[]> {
  const files = await searchCommons('incategory:"PD US FSA/OWI" insource:"hdl.loc.gov"', 2980, page);
  return files.flatMap(({ about, ...photo }) => {
    const libraryPage = about.Credit?.value.match(/hdl\.loc\.gov\/loc\.pnp\/fsac?\.\w+/)?.[0];
    if (!libraryPage || about.Restrictions?.value) return [];
    return {
      ...photo,
      license: "No known restrictions",
      licenseUrl: "https://guides.loc.gov/p-and-p-rights-and-restrictions/risk-assessment",
      findProof: async () => `https://${libraryPage}`,
    };
  });
}

/**
 * Photographers known for their large cameras. The categories are the reasons why these photos
 * are public domain. Ansel Adams made his for the National Park Service: most of his others aren't free.
 */
const MASTERS = [
  { name: "Eugène Atget", categories: "CC-PD-Mark", total: 2409 },
  { name: "Ansel Adams", categories: "PD US NPS", total: 227 },
  { name: "William Henry Jackson", categories: "PD US expired|PD-Detroit|PD USGS", total: 183 },
  { name: "Timothy H. O'Sullivan", categories: "CC-PD-Mark|PD US Army USACE|PD-old-100-expired", total: 113 },
];

/** Every page is from the next photographer, so Atget's 2,409 photos don't push out the others. */
async function masters(page: number): Promise<Candidate[]> {
  const { name, categories, total } = MASTERS[page % MASTERS.length];
  const files = await searchCommons(`insource:"Creator:${name}" incategory:"${categories}"`, total, Math.floor(page / MASTERS.length));
  return files.flatMap(({ about, ...photo }) => {
    // Another name next to it means that someone else changed the photo, and may have rights too.
    if (about.LicenseShortName?.value !== "Public domain" || about.Restrictions?.value || photo.creator !== name) return [];
    return { ...photo, license: "Public domain", licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/" };
  });
}

/** Searches Wikimedia Commons, oldest upload first, so the pages stay the same when new photos come in. */
async function searchCommons(search: string, total: number, page: number) {
  const skip = spread(page, total);
  if (skip === null) return [];

  const { query, error } = await getJson(
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2" +
      `&generator=search&gsrnamespace=6&gsrlimit=${PER_PAGE}&gsroffset=${skip}&gsrsort=create_timestamp_asc` +
      `&gsrsearch=${encodeURIComponent(`${search} filew:>1919`)}` +
      "&prop=imageinfo&iiprop=size|url|extmetadata&iiurlwidth=960",
  );
  if (error) throw new Error(`Wikimedia Commons says: ${error.info}`); // it answers "200 OK", also when it's too busy
  return (query?.pages ?? []).flatMap((file: any) => {
    const image = file.imageinfo[0];
    if (image.width > image.height * 2.5) return []; // a panorama is only a thin line on a phone
    const about: Record<string, { value: string }> = image.extmetadata;
    const preview: string = image.thumburl.split("?")[0];
    return {
      about,
      title: file.title.replace(/^File:/, "").replace(/( \(Unsplash[^)]*\))?\.\w+$/, "") as string,
      // Some photographers say exactly how they want to be named.
      creator: readName(about.Attribution?.value || about.Artist?.value || ""),
      sourceUrl: image.descriptionurl as string,
      previewUrl: preview,
      imageUrl: preview.replace("960px-", "1920px-"),
      width: 1920,
      height: Math.round((1920 * image.height) / image.width),
    };
  }) as (Omit<Candidate, "license" | "licenseUrl"> & { about: Record<string, { value: string }> })[];
}

/** Only CC0 and the plain CC BY licenses. Null for all others, like BY-SA or a version for one country. */
export function readLicense(url = ""): { license: string; licenseUrl: string } | null {
  if (/^https?:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0(\/|\/deed\.\w+)?$/.test(url)) return CC0;
  const version = url.match(/^https?:\/\/creativecommons\.org\/licenses\/by\/(2\.0|2\.5|3\.0|4\.0)(\/|\/deed\.\w+)?$/)?.[1];
  return version ? { license: `CC BY ${version}`, licenseUrl: `https://creativecommons.org/licenses/by/${version}/` } : null;
}

/** Takes the name out of a piece of web page, like '<a href="...">Dorothea Lange</a>'. */
export function readName(html: string): string {
  const name = html
    .replace(/<[^>]*>/g, " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#039;", "'")
    .replace(/\s+/g, " ")
    .trim();
  return !name || /unknown|not provided/i.test(name) ? "Unknown" : name;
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
      ...CC0,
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
