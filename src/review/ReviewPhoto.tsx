import { useState } from "react";
import { pickChoices } from "../../shared/choices.ts";
import { ELEMENT_LABELS, ELEMENTS, type Element } from "../../shared/elements.ts";
import type { CatalogPhoto, Question, Reveal, ReviewChange } from "../../shared/types.ts";
import { findPhotoProblems } from "../../shared/validate-photo.ts";
import { errorMessage, request } from "../api.ts";
import { Button } from "../components/Button.tsx";
import { Photo } from "../components/Photo.tsx";
import { RevealPanel } from "../components/RevealPanel.tsx";
import { Round } from "../components/Round.tsx";
import { Sketch } from "../components/Sketch.tsx";
import { followLink } from "../router.ts";
import styles from "./Review.module.css";

type Props = {
  photo: CatalogPhoto;
  onSaved: () => void;
  onDecided: () => void;
};

/**
 * One photo, in two steps. First you answer it like a visitor, without seeing
 * the label: if you pick something else, maybe the photo isn't clear enough.
 * Then you edit, and approve or reject.
 */
export function ReviewPhoto({ photo, onSaved, onDecided }: Props) {
  const [edited, setEdited] = useState(photo);
  const [playing, setPlaying] = useState(photo.status === "draft");
  const [myChoice, setMyChoice] = useState<Element | null>(null);
  const [showSketch, setShowSketch] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const choices = findPhotoProblems(edited).length === 0
    ? pickChoices(edited.id, edited.primaryElement, edited.otherElements)
    : [];

  if (playing && choices.length > 0) {
    return (
      <Round
        question={toQuestion(edited, choices)}
        savedReveal={null}
        onAnswer={async ({ choice }) => {
          setMyChoice(choice);
          return toReveal(edited, choice);
        }}
        nextLabel="Review"
        onNext={() => {
          setPlaying(false);
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  function edit(change: Partial<CatalogPhoto>) {
    setEdited({ ...edited, ...change });
    setMessage("Not saved yet.");
  }

  function choosePrimary(primaryElement: Element) {
    // The answer can't also be in the "also here" list.
    edit({ primaryElement, otherElements: edited.otherElements.filter((element) => element !== primaryElement) });
  }

  function toggleOther(element: Element) {
    const has = edited.otherElements.includes(element);
    edit({
      otherElements: has ? edited.otherElements.filter((other) => other !== element) : [...edited.otherElements, element],
    });
  }

  /** Saves the edits, together with a new status if you decided something. */
  async function save(status = photo.status) {
    setSaving(true);
    try {
      const { altText, primaryElement, otherElements, explanation, fieldCue } = edited;
      const change: ReviewChange = { altText, primaryElement, otherElements, explanation, fieldCue, status };
      await request(`/dev/photos/${photo.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      });
      setMessage("Saved.");
      if (status === photo.status) onSaved();
      else onDecided();
    } catch (reason) {
      setMessage(errorMessage(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className={styles.photoPage}>
      <Photo question={edited}>
        <Sketch sketch={edited.sketch} visible={showSketch} />
      </Photo>

      <div className={styles.panel}>
        <nav className={styles.top}>
          <a href="/review" onClick={followLink}>
            All photos
          </a>
          <span>{photo.status === "draft" ? "Waiting" : photo.status === "approved" ? "Approved" : "Rejected"}</span>
        </nav>

        {photo.reviewNote && <p className={styles.note}>Check first: {photo.reviewNote}</p>}

        <h1 className={styles.heading}>{ELEMENT_LABELS[edited.primaryElement]}</h1>
        <RevealPanel reveal={toReveal(edited, myChoice ?? edited.primaryElement)} />
        <p className={styles.hint}>
          Choices: {choices.map((choice) => ELEMENT_LABELS[choice].toLowerCase()).join(", ") || "not enough left"}.
          {myChoice && ` You picked ${ELEMENT_LABELS[myChoice].toLowerCase()}.`}
        </p>
        <div className={styles.buttons}>
          <Button onClick={() => setShowSketch(!showSketch)}>{showSketch ? "See the photo" : "See the shapes"}</Button>
          <Button onClick={() => setPlaying(true)}>Play it</Button>
        </div>

        <h2 className={styles.heading}>Edit</h2>
        <label className={styles.field}>
          Answer
          <select value={edited.primaryElement} onChange={(event) => choosePrimary(event.target.value as Element)}>
            {ELEMENTS.map((element) => (
              <option key={element} value={element}>
                {ELEMENT_LABELS[element]}
              </option>
            ))}
          </select>
        </label>

        <fieldset className={styles.others}>
          <legend>Also here (never offered as a wrong choice)</legend>
          {ELEMENTS.filter((element) => element !== edited.primaryElement).map((element) => (
            <label key={element}>
              <input
                type="checkbox"
                checked={edited.otherElements.includes(element)}
                onChange={() => toggleOther(element)}
              />
              {ELEMENT_LABELS[element]}
            </label>
          ))}
        </fieldset>

        <TextField label="Why it works" value={edited.explanation} onChange={(explanation) => edit({ explanation })} />
        <TextField label="Try this outside" value={edited.fieldCue} onChange={(fieldCue) => edit({ fieldCue })} />
        <TextField
          label="Description for screen readers (must not hint at the answer)"
          value={edited.altText}
          onChange={(altText) => edit({ altText })}
        />

        <div className={styles.decision}>
          <p role="status">{message}</p>
          <div className={styles.buttons}>
            {photo.status === "draft" ? (
              <Button disabled={saving} onClick={() => save("rejected")}>
                Reject
              </Button>
            ) : (
              <Button disabled={saving} onClick={() => save("draft")}>
                Back to waiting
              </Button>
            )}
            <Button disabled={saving} onClick={() => save()}>
              Save
            </Button>
            {photo.status === "draft" && (
              <Button disabled={saving} onClick={() => save("approved")}>
                Approve
              </Button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className={styles.field}>
      {label}
      <textarea rows={3} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function toQuestion(photo: CatalogPhoto, choices: Element[]): Question {
  const { id, file, width, height, altText } = photo;
  return { photoId: id, file, width, height, altText, choices };
}

function toReveal(photo: CatalogPhoto, choice: Element): Reveal {
  const { title, creator, sourceUrl, license, licenseUrl } = photo;
  return {
    choice,
    correct: choice === photo.primaryElement,
    primaryElement: photo.primaryElement,
    otherElements: photo.otherElements,
    explanation: photo.explanation,
    fieldCue: photo.fieldCue,
    sketch: photo.sketch,
    votes: null,
    credit: { title, creator, sourceUrl, license, licenseUrl },
  };
}
