import type { Metadata } from "next";
import { ProjectsGallery } from "@/components/projects/ProjectsGallery";

export const metadata: Metadata = {
  title: "Proyek — Muhammad Satriadji Mukti",
};

export default function ProjectsPage() {
  return <ProjectsGallery />;
}
