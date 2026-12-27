import type { Project } from "@/lib/projects";

export type ProjectSort = "trending" | "newest" | "loved" | "oldest";

export function filterAndSortProjects(
  projects: Project[],
  search: string,
  sort: ProjectSort,
  commentCounts: Record<string, number>,
  now = Date.now(),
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

    const score = (project: Project) => {
      const daysOld = Math.max(0, (now - Date.parse(project.created_at)) / 86_400_000);
      const engagement = project.likes + (commentCounts[project.id] ?? 0) * 2;
      const details =
        (project.description.trim() ? 1 : 0) +
        Math.min(project.extensions.split(",").filter((extension) => extension.trim()).length, 3) * 0.5;
      return (engagement + details) / (1 + daysOld / 14);
    };
    return score(b) - score(a) || newestFirst;
  });
}
