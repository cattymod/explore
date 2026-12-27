import { useState, useMemo, useCallback, useEffect } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import Header from "@/components/Header";
import CommunityNav from "@/components/CommunityNav";
import PadletMigrationCard from "@/components/PadletMigrationCard";
import ProjectCard from "@/components/ProjectCard";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getProjects, toggleLike, type Project } from "@/lib/projects";
import { getProfilesByUserIds } from "@/lib/profiles";
import { filterAndSortProjects, type ProjectSort } from "@/lib/projectSorting";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const Index = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [usernames, setUsernames] = useState<Record<string, string | null>>({});
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<ProjectSort>("trending");
  const [loading, setLoading] = useState(true);

  const loadProjects = useCallback(async () => {
    const data = await getProjects();
    setProjects(data);
    const counts: Record<string, number> = {};
    const projectIds = data.map((project) => project.id);
    for (let offset = 0; offset < projectIds.length; offset += 1000) {
      let commentOffset = 0;
      while (true) {
        const { data: comments, error } = await supabase
          .from("comments")
          .select("project_id")
          .in("project_id", projectIds.slice(offset, offset + 1000))
          .not("project_id", "is", null)
          .range(commentOffset, commentOffset + 999);
        if (error) {
          toast.error("Couldn't load project comment activity.");
          break;
        }
        (comments || []).forEach(({ project_id }) => {
          if (project_id) counts[project_id] = (counts[project_id] || 0) + 1;
        });
        if (!comments || comments.length < 1000) break;
        commentOffset += 1000;
      }
    }
    setCommentCounts(counts);
    const ownerIds = data.map((p) => p.owner_id).filter(Boolean) as string[];
    const profileMap = await getProfilesByUserIds(ownerIds);
    const map: Record<string, string | null> = {};
    Object.values(profileMap).forEach((p) => {
      map[p.user_id] = p.username;
    });
    setUsernames(map);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const regularProjects = useMemo(() => projects.filter((project) => project.category !== "jr"), [projects]);

  const filtered = useMemo(
    () => filterAndSortProjects(regularProjects, search, sort, commentCounts),
    [regularProjects, search, sort, commentCounts],
  );

  const handleToggleLike = useCallback(async (id: string) => {
    await toggleLike(id);
    await loadProjects();
  }, [loadProjects]);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-5xl mx-auto px-4 py-6">
        <CommunityNav />
        <div className="mb-8 flex max-w-xl mx-auto gap-2">
          <div className="relative min-w-0 flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-card border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring text-sm"
            />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={`Project filter: ${sort === "loved" ? "Most loved" : sort}`}
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-input bg-card px-3 text-sm font-medium text-foreground hover:bg-secondary"
              >
                <SlidersHorizontal size={16} />
                <span className="hidden sm:inline">{sort === "loved" ? "Most loved" : sort[0].toUpperCase() + sort.slice(1)}</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" aria-label="Filter projects">
              <DropdownMenuRadioGroup value={sort} onValueChange={(value) => setSort(value as ProjectSort)}>
                <DropdownMenuRadioItem value="trending">Trending</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="newest">Newest</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="loved">Most loved</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="oldest">Oldest</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          <PadletMigrationCard />
          {!loading && filtered.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              onToggleLike={handleToggleLike}
              onChanged={loadProjects}
              ownerUsername={p.owner_id ? usernames[p.owner_id] ?? null : null}
            />
          ))}
        </div>
        {loading ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground">Loading projects...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-lg font-semibold">
              {regularProjects.length === 0 ? "No projects yet!" : "No projects found."}
            </p>
            {regularProjects.length === 0 && (
              <p className="text-muted-foreground text-sm mt-2">Projects shared to CattyMod will appear here.</p>
            )}
          </div>
        ) : null}
      </main>
    </div>
  );
};

export default Index;
