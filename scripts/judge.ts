/**
 * Lets AI models on Cloudflare (Workers AI) look at a photo: is it a clear example of one
 * element, and what should its text say? They run within the free daily allowance. On the
 * free plan they stop when it's used up, and never cost money.
 */
import sharp from "sharp";
import { pickChoices } from "../shared/choices.ts";
import { ELEMENT_LABELS, ELEMENTS, type Element } from "../shared/elements.ts";
import { runCf } from "./cloudflare.ts";

const JUDGE = "clef-2"; // answers multiple-choice questions, with how sure it is of every option
const PLAYER = "@cf/google/gemma-4-26b-a4b-it"; // a different model, so they don't share every mistake
const WRITER = "@cf/qwen/qwen3.8-27b";

// Cloudflare's free plan stops at 10,000 neurons a day and never bills. We stop ourselves at half
// of that, so it would stay free even if the account ever moves to a paid plan.
const MAX_NEURONS = 5000;
const JUDGE_NEURONS_PER_TOKEN = 21818 / 1_000_000; // the judge only reports tokens, the others report neurons
let used = 0;
export const neuronsUsed = () => Math.round(used);

// The rules a photo has to pass. Stricter means fewer photos, but clearer ones.
const MIN_SURE = 0.65; // how much the main element has to win from all others, from 0 to 1
const MIN_STRENGTH = 2; // 0 weak, 1 ordinary, 2 good, 3 excellent
const PRESENT = 0.3; // from here on, another element may also be in the photo, so it's never a wrong choice
const MAX_DOUBT = 0.5; // for borders, upsetting pictures and things that aren't photographs
const STARTS = [0, 3, 7]; // the judge gets the list of elements three times, starting at another one

const MEANING: Record<Element, string> = {
  "rule-of-thirds": "The subject sits clearly off center, about a third from an edge, and that placement makes the picture work",
  "leading-lines": "Lines such as roads, rails or edges pull the eye through the picture to a subject or into the distance",
  symmetry: "Two halves mirror each other, and that balance holds the picture together",
  framing: "Something in the scene, like a doorway, arch or branches, surrounds the subject",
  "negative-space": "Large empty areas around a small subject make it stand out",
  pattern: "Repeating shapes or a rhythm of similar things is what you notice first",
  diagonals: "Slanted lines or a tilted arrangement give the picture energy",
  layering: "Separate foreground, middle and background planes create depth",
  "fill-the-frame": "The subject takes up almost the whole picture, with hardly any background",
  light: "Strong light and shadow, not the objects themselves, shape the picture",
};
const QUESTION =
  "Which of these does the most work in the composition of this photo? Without it, the photo would fall apart. Judge only what you see.";

export type Judgment = {
  element: Element;
  otherElements: Element[];
  sure: number;
  strength: number;
  /** Why we don't use it. An empty list means it's a clear example. Never names the element. */
  problems: string[];
};
export type Texts = { explanation: string; fieldCue: string; altText: string };

/** Shrinks a photo to what the models need, in black and white like on the site. */
export async function toDataUrl(photo: Buffer | string, size = 800): Promise<string> {
  const image = sharp(photo).grayscale().resize(size, size, { fit: "inside" });
  // It travels inside one command, and Linux allows at most 128 KB there.
  for (const quality of [80, 60, 40, 20]) {
    const text = (await image.clone().jpeg({ quality }).toBuffer()).toString("base64");
    if (text.length < size * 125) return `data:image/jpeg;base64,${text}`;
  }
  throw new Error("the photo has too much detail to send");
}

/** Asks the judge everything we want to know about a photo, in one go. */
export function look(image: string): Record<string, any> {
  // The same question with the options in another order: a real answer doesn't depend on that.
  const orders = STARTS.map((start) => [...ELEMENTS.slice(start), ...ELEMENTS.slice(0, start)]);
  return askJudge("A black and white photo.", [image], {
    ...Object.fromEntries(
      orders.map((order, index) => [
        `main${index}`,
        { type: "choice", instructions: QUESTION, criteria: Object.fromEntries(order.map((element) => [element, MEANING[element]])) },
      ]),
    ),
    ...Object.fromEntries(
      ELEMENTS.map((element) => [`has-${element}`, yesNo(`Is this clearly part of the composition? ${ELEMENT_LABELS[element]}: ${MEANING[element]}`)]),
    ),
    strength: {
      type: "score",
      instructions: "How strong and clear is the composition, as an example to teach beginners from?",
      criteria: ["Weak or cluttered, a plain record of something", "Ordinary", "Good, one clear idea", "Excellent, one idea you see at once"],
    },
    photograph: yesNo("Is this a photograph of a real scene? Not a painting, drawing, map, diagram, or a picture from a microscope, telescope or satellite."),
    border: yesNo("Is there a paper border, a mount, or a printed caption around the photo?"),
    upsetting: yesNo("Could this photo upset people? For example nudity, violence, death, or people shown in a demeaning way."),
  });
}

/** Turns the model's numbers into a judgment. No AI in here, so it's easy to test. */
export function decide(answers: Record<string, any>): Judgment {
  const mains = STARTS.map((_, index) => answers[`main${index}`]);
  const average = (element: Element) => mains.reduce((sum, main) => sum + main.probabilities[element], 0) / mains.length;
  const [element] = [...ELEMENTS].sort((a, b) => average(b) - average(a));
  const sure = average(element);
  const strength = answers.strength.score;

  const problems: string[] = [];
  if (mains.some((main) => main.choice !== element)) problems.push("the answer changes with the order of the choices");
  if (sure < MIN_SURE) problems.push("no single element clearly wins");
  if (strength < MIN_STRENGTH) problems.push("the composition isn't strong enough");
  if (answers.photograph.noul < 1 - MAX_DOUBT) problems.push("it may not be a photograph");
  if (answers.border.noul > MAX_DOUBT) problems.push("it has a border");
  if (answers.upsetting.noul > MAX_DOUBT) problems.push("it could upset people");

  // Strongest first, because the site only names the first two.
  const present = (other: Element) => answers[`has-${other}`].noul;
  const otherElements = ELEMENTS.filter((other) => other !== element && present(other) >= PRESENT).sort((a, b) => present(b) - present(a));
  if (otherElements.length > ELEMENTS.length - 4) problems.push("too much is going on"); // 3 wrong choices have to be left
  return { element, otherElements, sure, strength, problems };
}

/** The clearest photo first. But photos from one source go before all others, so every source gets a turn. */
export function bestFirst<Seen extends { source: string; judgment: Judgment }>(seen: Seen[], turn: string): Seen[] {
  const score = ({ source, judgment }: Seen) => judgment.sure * judgment.strength + (source === turn ? 100 : 0);
  return [...seen].sort((a, b) => score(b) - score(a));
}

/** Another model plays the photo like a visitor: 4 choices, no hints. */
export function playsTheSame(image: string, id: string, { element, otherElements }: Judgment): boolean {
  const choices = pickChoices(id, element, otherElements);
  const options = choices.map((choice) => `- ${choice}: ${MEANING[choice]}`).join("\n");
  const reply = askWriter(PLAYER, `${QUESTION}\n${options}\nReply with only the id of one option.`, image);
  return reply.trim() === element;
}

/** Compares two photos that have light and dark in the same places. */
export async function isSamePhoto(a: Buffer | string, b: Buffer | string): Promise<boolean> {
  const { same } = askJudge("Two black and white images.", [await toDataUrl(a, 400), await toDataUrl(b, 400)], {
    same: yesNo("Are these two images the same photograph? One may be cropped, mirrored, or have other brightness. A similar scene is not the same photograph."),
  });
  return same.noul >= 0.3; // rather lose a new photo than show one twice
}

/** Writes the lesson. Returns null if the text breaks our rules or says things that aren't in the photo. */
export function write(image: string, element: Element): Texts | null {
  const reply = askWriter(
    WRITER,
    `This photo teaches beginners one idea about composition. The idea: ${ELEMENT_LABELS[element]}. ${MEANING[element]}.
Reply with only JSON, with these three texts in plain, simple English:
"explanation": exactly two short sentences. The first says what in this photo shows the idea. Name only what is clearly visible. The second says what that does to the person looking: a feeling, like "It feels calm", or where the eye goes. Keep it modest, not dramatic. Don't write the words "the idea" or "the viewer".
"fieldCue": one small thing to try outside with a camera, under 15 words, starting with a lowercase verb and ending with a period.
"altText": one sentence that says what is in the photo, for someone who can't see it. Don't mention composition, and don't hint at the idea.`,
    image,
  );
  const texts = readTexts(reply, element);
  if (!texts) return null;

  const { honest } = askJudge(`${texts.altText} ${texts.explanation}`, [image], {
    honest: yesNo("Is every object and shape this text describes really visible in the photo? What it says about feelings doesn't count."),
  });
  return honest.noul >= 0.5 ? texts : null;
}

/** Takes the three texts out of a reply, or null if one is missing or breaks a rule. */
export function readTexts(reply: string, element: Element): Texts | null {
  let found: Partial<Texts>;
  try {
    found = JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
  } catch {
    return null;
  }
  const { explanation, fieldCue, altText } = found;
  if (![explanation, fieldCue, altText].every((text) => typeof text === "string" && /^\S.*\.$/.test(text))) return null;
  if (explanation!.split(/[.!?](?:\s|$)/).filter(Boolean).length !== 2) return null;

  // Everyone can read the alt text before answering. The first 4 letters also catch "framed" for "framing".
  const giveaways = ELEMENT_LABELS[element].toLowerCase().split(" ").filter((word) => word.length > 3);
  if (giveaways.some((word) => altText!.toLowerCase().includes(word.slice(0, 4)))) return null;
  return { explanation: explanation!, fieldCue: fieldCue!, altText: altText! };
}

function yesNo(instructions: string) {
  return { type: "noul", instructions }; // Cloudflare's name for a yes/no question
}

function askJudge(state: string, images: string[], questions: object): Record<string, any> {
  return run(`@cf/cloudflare/${JUDGE}`, { model: JUDGE, state, images, questions }).answers;
}

function askWriter(model: string, text: string, image: string): string {
  const content = [{ type: "text", text }, { type: "image_url", image_url: { url: image } }];
  const reply = run(model, { messages: [{ role: "user", content }], max_tokens: 400, chat_template_kwargs: { enable_thinking: false } });
  return reply.choices[0].message.content ?? "";
}

function run(model: string, body: object): any {
  if (used >= MAX_NEURONS) throw new Error(`stopped: we used our ${MAX_NEURONS} neurons for tonight`);
  try {
    const reply = JSON.parse(runCf(["ai", "run", model, "--body", JSON.stringify(body)], "remote"));
    const result = reply.result ?? reply;
    used += countNeurons(result.usage);
    return result;
  } catch (error) {
    // The full error repeats the question, and that can give away the answer in the public logs.
    const { stdout, stderr } = error as { stdout?: string; stderr?: string };
    const reason = stdout || stderr || "no reason given";
    throw new Error(`${model} didn't answer: ${reason.slice(0, 300)}`);
  }
}

/** If a reply doesn't say what it cost, we can't guard the budget, so that's an error. */
export function countNeurons(usage?: { neurons?: number; input_tokens?: number }): number {
  const neurons = usage?.neurons ?? (usage?.input_tokens ?? NaN) * JUDGE_NEURONS_PER_TOKEN;
  if (!Number.isFinite(neurons)) throw new Error("the model didn't say how much it used");
  return neurons;
}
