import type { Metadata } from "next";
import { Arcade } from "@/components/arcade/Arcade";

export const metadata: Metadata = {
  title: "Arcade — Muhammad Satriadji Mukti",
  robots: { index: false, follow: false },
};

export default function ArcadePage() {
  return <Arcade />;
}
