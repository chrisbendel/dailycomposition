import type { Reveal } from "../../shared/types.ts";
import { CC_BY } from "../../shared/validate-photo.ts";

/** Who made a photo, where it's from and why we may use it. */
export function Credit({ credit }: { credit: Reveal["credit"] }) {
  return (
    <>
      <a href={credit.sourceUrl} target="_blank" rel="noreferrer">
        {credit.title}
      </a>{" "}
      by {credit.creator} (
      <a href={credit.licenseUrl} target="_blank" rel="noreferrer">
        {credit.license}
      </a>
      {CC_BY.test(credit.licenseUrl) && ", black and white version by us"})
    </>
  );
}
