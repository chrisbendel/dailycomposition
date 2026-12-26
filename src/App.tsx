import { lazy, Suspense } from "react";
import { Header } from "./components/Header.tsx";
import { Message } from "./components/Message.tsx";
import { DayPage } from "./pages/DayPage.tsx";
import { PastPage } from "./pages/PastPage.tsx";
import { usePath } from "./router.ts";

// These only exist while running `npm run dev`. Vite replaces import.meta.env.DEV with
// false in the real build, which removes the pages from it completely.
const ReviewPage = import.meta.env.DEV ? lazy(() => import("./review/ReviewPage.tsx")) : null;
const DesignPage = import.meta.env.DEV ? lazy(() => import("./design/DesignPage.tsx")) : null;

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
    </>
  );
}

function Page({ path }: { path: string }) {
  const pastDate = path.match(/^\/past\/(\d{4}-\d{2}-\d{2})$/)?.[1];

  if (path === "/") return <DayPage />;
  if (path === "/past") return <PastPage />;
  if (pastDate) return <DayPage key={pastDate} date={pastDate} />;
  return <Message text="This page doesn't exist." />;
}
