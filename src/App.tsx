import { lazy, Suspense } from "react";
import { Header } from "./components/Header.tsx";
import { Message } from "./components/Message.tsx";
import { DayPage } from "./pages/DayPage.tsx";
import { PastPage } from "./pages/PastPage.tsx";
import { PracticePage } from "./pages/PracticePage.tsx";
import { usePath } from "./router.ts";

// These only exist while running `npm run dev`. Vite replaces import.meta.env.DEV with
// false in the real build, which removes the pages from it completely.
const ReviewPage = import.meta.env.DEV ? lazy(() => import("./review/ReviewPage.tsx")) : null;
const DesignPage = import.meta.env.DEV ? lazy(() => import("./design/DesignPage.tsx")) : null;

export function App() {
  const path = usePath();

  const pastDate = path.match(/^\/past\/(\d{4}-\d{2}-\d{2})$/)?.[1];

  if (path === "/") return <DayPage />;
  if (path === "/past") return <PastPage />;
  if (pastDate) return <DayPage key={pastDate} date={pastDate} />;
  if (path === "/practice") return <PracticePage />;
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
  return (
    <>
      <Header />
      <Message text="This page doesn't exist." />
    </>
  );
}
