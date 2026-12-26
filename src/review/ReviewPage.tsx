import { useEffect, useState } from "react";
import type { CatalogPhoto, PhotoStatus } from "../../shared/types.ts";
import { errorMessage, request } from "../api.ts";
import { ContactSheet } from "../components/ContactSheet.tsx";
import { Message } from "../components/Message.tsx";
import { followLink, navigate, usePath } from "../router.ts";
import { ReviewPhoto } from "./ReviewPhoto.tsx";
import styles from "./Review.module.css";

const GROUPS: { status: PhotoStatus; title: string }[] = [
  { status: "draft", title: "Waiting" },
  { status: "approved", title: "Approved" },
  { status: "rejected", title: "Rejected" },
];

/** Local only: decide which photos go on the site. /review is the list, /review/<id> one photo. */
export default function ReviewPage() {
  const id = usePath().split("/")[2];
  const [photos, setPhotos] = useState<CatalogPhoto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      const result = await request<{ photos: CatalogPhoto[] }>("/dev/photos");
      setPhotos(result.photos);
      return result.photos;
    } catch (reason) {
      setError(errorMessage(reason));
      return [];
    }
  }

  useEffect(() => {
    load();
  }, []);

  /** After a decision, go straight to the next waiting photo, or to the list when there are none. */
  async function handleDecision() {
    const waiting = (await load()).filter((photo) => photo.status === "draft");
    const next = waiting.find((photo) => photo.id > id) ?? waiting[0];
    navigate(next ? `/review/${next.id}` : "/review");
  }

  if (error) return <Message text={error} />;
  if (!photos) return null;

  if (id) {
    const photo = photos.find((candidate) => candidate.id === id);
    if (!photo) return <Message text="There is no photo with this id." />;
    return <ReviewPhoto key={id} photo={photo} onSaved={load} onDecided={handleDecision} />;
  }

  const questions = photos.filter((photo) => photo.status === "draft" && photo.reviewNote);

  return (
    <main className={styles.list}>
      <h1 className={styles.title}>Review photos</h1>
      {questions.length > 0 && (
        <section className={styles.group}>
          <h2 className={styles.heading}>Questions for you</h2>
          {/* No answers in here, so it doesn't spoil the photo. */}
          {questions.map((photo) => (
            <p key={photo.id}>
              {photo.id}: {photo.reviewNote}{" "}
              <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
                Source page
              </a>
            </p>
          ))}
        </section>
      )}
      {GROUPS.map(({ status, title }) => {
        const group = photos.filter((photo) => photo.status === status);
        return (
          <section key={status} className={styles.group}>
            <h2 className={styles.heading}>
              {title} ({group.length})
            </h2>
            <ContactSheet items={group.map((photo) => ({ ...photo, href: `/review/${photo.id}`, label: photo.id }))} />
          </section>
        );
      })}
      <a href="/" onClick={followLink}>
        Back to the site
      </a>
    </main>
  );
}
