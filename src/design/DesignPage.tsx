import type { ReactNode } from "react";
import { ELEMENTS } from "../../shared/elements.ts";
import type { Reveal, Shape } from "../../shared/types.ts";
import { Button } from "../components/Button.tsx";
import { Choices } from "../components/Choices.tsx";
import { Header } from "../components/Header.tsx";
import { LookProgress } from "../components/LookProgress.tsx";
import { Message } from "../components/Message.tsx";
import { Overlay } from "../components/Overlay.tsx";
import { RevealPanel } from "../components/RevealPanel.tsx";
import { TapTarget } from "../components/TapTarget.tsx";
import tokensCss from "../styles/tokens.css?raw";
import styles from "./DesignPage.module.css";

// Read the token names from the file itself, so this page can't get out of date.
const tokens = [...new Set([...tokensCss.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((match) => match[1]))];
const named = (...prefixes: string[]) =>
  tokens.filter((token) => prefixes.some((prefix) => token.startsWith(prefix)));

const colors = named("--neutral", "--accent", "--correct", "--incorrect", "--overlay-shadow");
const texts = named("--text");
const spaces = named("--space");
const radii = named("--radius");
const rest = tokens.filter((token) => ![...colors, ...texts, ...spaces, ...radii].includes(token));

const shapes: Record<string, Shape[]> = {
  thirds: [{ type: "thirds" }, { type: "point", at: [66.67, 33.33] }],
  line: [{ type: "line", points: [[5, 95], [35, 60], [60, 45], [90, 40]] }],
  area: [{ type: "area", points: [[25, 20], [75, 20], [75, 85], [25, 85]] }],
  ellipse: [{ type: "ellipse", center: [50, 50], radius: [30, 35] }],
};

const sampleReveal: Reveal = {
  tapX: 30,
  tapY: 40,
  choice: "framing",
  correct: false,
  primaryElement: "light",
  otherElements: ["diagonals", "layering"],
  explanation: "The explanation says in one or two sentences why the photo works.",
  fieldCue: "one line to try the next time you're out.",
  overlay: [],
  votes: {
    total: 40,
    counts: [
      { element: "framing", votes: 10 },
      { element: "pattern", votes: 4 },
      { element: "symmetry", votes: 2 },
      { element: "light", votes: 24 },
    ],
  },
  credit: {
    title: "Photo title",
    creator: "Photographer",
    sourceUrl: "https://example.com",
    license: "CC0 1.0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
};

/** Local only: every token and component on one page. */
export default function DesignPage() {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Design</h1>

      <Section title="Colors">
        <div className={styles.grid}>
          {colors.map((token) => (
            <div key={token}>
              <div className={styles.swatch} style={{ background: `var(${token})` }} />
              <code>{token}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Text sizes">
        {texts.map((token) => (
          <p key={token} style={{ fontSize: `var(${token})` }}>
            Learn to see photos. <code>{token}</code>
          </p>
        ))}
      </Section>

      <Section title="Spacing">
        {spaces.map((token) => (
          <div key={token} className={styles.row}>
            <div className={styles.space} style={{ width: `var(${token})` }} />
            <code>{token}</code>
          </div>
        ))}
      </Section>

      <Section title="Radii">
        <div className={styles.grid}>
          {radii.map((token) => (
            <div key={token}>
              <div className={styles.swatch} style={{ borderRadius: `var(${token})` }} />
              <code>{token}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Other tokens">
        <table className={styles.table}>
          <tbody>
            {rest.map((token) => (
              <tr key={token}>
                <td>
                  <code>{token}</code>
                </td>
                <td>{getComputedStyle(document.documentElement).getPropertyValue(token)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Header">
        <Header />
      </Section>

      <Section title="Button">
        <div className={styles.row}>
          <Button onClick={() => {}}>Plain</Button>
          <Button variant="primary" onClick={() => {}}>
            Primary
          </Button>
          <Button disabled onClick={() => {}}>
            Disabled
          </Button>
        </div>
      </Section>

      <Section title="Choices">
        <Choices choices={ELEMENTS.slice(0, 4)} onChoose={() => {}} />
      </Section>

      <Section title="Look progress">
        <LookProgress running={false} />
        <LookProgress running />
      </Section>

      <Section title="Overlay shapes, with a tap">
        <div className={styles.grid}>
          {Object.entries(shapes).map(([name, example]) => (
            <div key={name}>
              <div className={styles.fakePhoto}>
                <Overlay shapes={example} tap={[20, 25]} />
              </div>
              <code>{name}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Tap target">
        <div className={styles.fakePhoto}>
          <TapTarget onTap={(point) => console.log("tap", point)} />
        </div>
      </Section>

      <Section title="Reveal, with votes">
        <RevealPanel reveal={sampleReveal} />
      </Section>

      <Section title="Message">
        <Message text="Couldn't reach the server." onRetry={() => {}} />
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>{title}</h2>
      {children}
    </section>
  );
}
