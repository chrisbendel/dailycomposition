import type { ComponentType } from "react";
import river from "../../catalog/lesson-photos/lesson-003.json";
import trunks from "../../catalog/lesson-photos/lesson-012.json";
import horses from "../../catalog/lesson-photos/lesson-019.json";
import type { Element } from "../../shared/elements.ts";
import type { LessonPhoto } from "../../shared/types.ts";
import { BusyScene } from "./BusyScene.tsx";
import { LightAndDark } from "./LightAndDark.tsx";
import { WinterWoods } from "./WinterWoods.tsx";

type LessonEntry = {
  path: string;
  title: string;
  /** What you learn, in one short sentence. */
  summary: string;
  /** "Next time you're out" in one or two short sentences, for the Outside page. */
  task: string;
  /** Not one of the two photos you compare, so the list gives nothing away. */
  photo: LessonPhoto;
  /** Photos of the day with this answer link to the lesson. Leave it out if no element fits. */
  element?: Element;
  Page: ComponentType;
};

/** Every lesson, in the order of the list. A new lesson only needs its page and a line here. */
export const LESSONS: LessonEntry[] = [
  {
    path: "/lessons/light-and-dark",
    title: "Light and dark",
    summary: "Spot the big shapes before the details.",
    task: "Find something in front of a plain wall or the sky. Walk around until it's a lot darker or lighter than what's behind it.",
    photo: river,
    element: "light",
    Page: LightAndDark,
  },
  {
    path: "/lessons/winter-woods",
    title: "Winter woods",
    summary: "Find a photo in all those branches.",
    task: "Walk around one tree and watch the gaps next to it. Stop where there's clean snow or sky on both sides.",
    photo: trunks,
    Page: WinterWoods,
  },
  {
    path: "/lessons/busy-scene",
    title: "A busy scene",
    summary: "Pick one thing in a crowd and leave out the rest.",
    task: "Look at a busy place through a hole in a piece of cardboard. Find three photos, and only take the one you like best.",
    photo: horses,
    Page: BusyScene,
  },
];
