import { redirect } from "next/navigation";

// cacheComponents validates instant navigations; a redirect is not an instant render.
export const instant = false;

export default function Home() {
  redirect("/boards/product");
}
