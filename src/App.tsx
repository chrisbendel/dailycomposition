import { lazy, Suspense } from "react";
import { Header } from "./components/Header.tsx";
import { Message } from "./components/Message.tsx";
import { DailyPage } from "./pages/DailyPage.tsx";
import { PracticePage } from "./pages/PracticePage.tsx";
import { usePath } from "./router.ts";

// Only exists while running `npm run dev`. Vite replaces import.meta.env.DEV with
// false in the real build, which removes the page from it completely.
const DesignPage = import.meta.env.DEV ? lazy(() => import("./design/DesignPage.tsx")) : null;

export function App() {
  const path = usePath();

  if (path === "/") return <DailyPage />;
  if (path === "/practice") return <PracticePage />;
  if (path === "/design" && DesignPage) {
    return (
      <Suspense>
        <DesignPage />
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
