import { lazy, Suspense, useEffect } from "react";
import { ColorSwitch } from "./components/ColorSwitch.tsx";
import { Header } from "./components/Header.tsx";
import { Message } from "./components/Message.tsx";
import { longDate } from "./dates.ts";
import { LESSONS } from "./lessons/lessons.ts";
import { DayPage } from "./pages/DayPage.tsx";
import { LessonsPage } from "./pages/LessonsPage.tsx";
import { OutsidePage } from "./pages/OutsidePage.tsx";
import { PastPage } from "./pages/PastPage.tsx";
import { usePath } from "./router.ts";

// These only exist while running `npm run dev`. Vite replaces import.meta.env.DEV with
// false in the real build, which removes the pages from it completely.
const ReviewPage = import.meta.env.DEV ? lazy(() => import("./review/ReviewPage.tsx")) : null;
const DesignPage = import.meta.env.DEV ? lazy(() => import("./design/DesignPage.tsx")) : null;

const PAGE_NAMES: Record<string, string> = { "/past": "Past days", "/lessons": "Lessons", "/outside": "Outside" };

export function App() {
  const path = usePath();

  if (path === "/design" && DesignPage) {
    return (
      <Suspense>
        <DesignPage />
      </Suspense>
    );
  }
  if (/^\/review(\/|$)/.test(path) && ReviewPage) {
    return (
      <Suspense>
        <ReviewPage />
      </Suspense>
    );
  }

  // The header is outside the page, so it stays put while you go from photo to photo.
  return (
    <>
      <Header />
      <Page path={path} />
      <ColorSwitch />
    </>
  );
}

function Page({ path }: { path: string }) {
  const pastDate = path.match(/^\/past\/(\d{4}-\d{2}-\d{2})$/)?.[1];
  const lesson = LESSONS.find((item) => item.path === path);

  // The name in the browser tab. Screen readers also use it to say which page this is.
  const name = pastDate ? longDate(pastDate) : (lesson?.title ?? PAGE_NAMES[path] ?? "");
  useEffect(() => {
    document.title = name ? `${name} - Daily Composition` : "Daily Composition";
  }, [name]);

  if (path === "/") return <DayPage />;
  if (path === "/past") return <PastPage />;
  if (path === "/lessons") return <LessonsPage />;
  if (path === "/outside") return <OutsidePage />;
  if (lesson) return <lesson.Page />;
  if (pastDate) return <DayPage key={pastDate} date={pastDate} />;
  return <Message text="This page doesn't exist." />;
}
