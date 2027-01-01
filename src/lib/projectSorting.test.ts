import { expect, it } from "vitest";
import { filterAndSortProjects } from "./projectSorting";
import type { Project } from "./projects";

const projects = [
  { id: "new", name: "Fresh Game", description: "", extensions: "Pen", likes: 1, views: 30, created_at: "2026-05-31T00:00:00Z" },
  { id: "popular", name: "Popular Game", description: "A puzzle", extensions: "Music", likes: 20, views: 5, created_at: "2026-05-01T00:00:00Z" },
] as Project[];

it("ranks trending by views plus loves without description or age weighting", () => {
  expect(filterAndSortProjects(projects, "", "trending").map((p) => p.id))
    .toEqual(["new", "popular"]);
  const loved = projects.map(p => p.id === "popular" ? { ...p, likes: 40 } : p);
  expect(filterAndSortProjects(loved, "", "trending").map(p => p.id)).toEqual(["popular", "new"]);
});

it("supports newest, most loved, oldest, and searching extensions", () => {
  expect(filterAndSortProjects(projects, "", "newest").map((p) => p.id))
    .toEqual(["new", "popular"]);
  expect(filterAndSortProjects(projects, "", "loved").map((p) => p.id))
    .toEqual(["popular", "new"]);
  expect(filterAndSortProjects(projects, "", "oldest").map((p) => p.id))
    .toEqual(["popular", "new"]);
  expect(filterAndSortProjects(projects, "music", "newest").map((p) => p.id))
    .toEqual(["popular"]);
});
