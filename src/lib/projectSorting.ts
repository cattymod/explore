import type { Project } from "@/lib/projects";

export type ProjectSort = "trending" | "newest" | "loved" | "oldest";

export function filterAndSortProjects(
  projects: Project[],
  search: string,
  sort: ProjectSort,
): Project[] {
  const query = search.trim().toLowerCase();
  const filtered = projects.filter((project) => {
    if (!query) return true;
    return [project.name, project.description, project.extensions]
      .some((value) => value.toLowerCase().includes(query));
  });

  return filtered.sort((a, b) => {
    const newestFirst = Date.parse(b.created_at) - Date.parse(a.created_at);
    if (sort === "newest") return newestFirst;
    if (sort === "oldest") return -newestFirst;
    if (sort === "loved") return b.likes - a.likes || newestFirst;

    const score = (project: Project) => (project.views ?? 0) + project.likes;
    return score(b) - score(a) || newestFirst;
  });
}
