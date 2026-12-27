import { expect, it } from "vitest";
import { filterAndSortProjects } from "./projectSorting";
import type { Project } from "./projects";

const now = Date.parse("2026-06-01T00:00:00Z");
const projects = [
  { id: "new", name: "Fresh Game", description: "", extensions: "Pen", likes: 1, created_at: "2026-05-31T00:00:00Z" },
  { id: "popular", name: "Popular Game", description: "A puzzle", extensions: "Music", likes: 20, created_at: "2026-05-01T00:00:00Z" },
] as Project[];

it("ranks recent likes and comments as trending signals", () => {
  expect(filterAndSortProjects(projects, "", "trending", { new: 0, popular: 30 }, now).map((p) => p.id))
    .toEqual(["popular", "new"]);
});

it("supports newest, most loved, oldest, and searching extensions", () => {
  expect(filterAndSortProjects(projects, "", "newest", {}, now).map((p) => p.id))
    .toEqual(["new", "popular"]);
  expect(filterAndSortProjects(projects, "", "loved", {}, now).map((p) => p.id))
    .toEqual(["popular", "new"]);
  expect(filterAndSortProjects(projects, "", "oldest", {}, now).map((p) => p.id))
    .toEqual(["popular", "new"]);
  expect(filterAndSortProjects(projects, "music", "newest", {}, now).map((p) => p.id))
    .toEqual(["popular"]);
});
