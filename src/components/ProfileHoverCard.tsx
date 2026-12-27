import { useState } from "react";
import type { ReactElement } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_AVATAR, type Profile } from "@/lib/profiles";

type ProfileProject = { id: string; thumbnail_url: string };

export default function ProfileHoverCard({
  profile,
  children,
}: {
  profile: Profile;
  children: ReactElement;
}) {
  const [projects, setProjects] = useState<ProfileProject[]>([]);
  const [loaded, setLoaded] = useState(false);

  const loadProjects = async () => {
    if (loaded) return;
    try {
      const { data, error } = await supabase
        .from("projects")
        .select("id,thumbnail_url")
        .eq("owner_id", profile.user_id)
        .order("created_at", { ascending: false })
        .limit(4);

      if (error) {
        toast.error("Couldn't load this user's projects.");
        return;
      }

      setProjects(data || []);
      setLoaded(true);
    } catch {
      toast.error("Couldn't load this user's projects.");
    }
  };

  return (
    <HoverCard openDelay={250} closeDelay={150} onOpenChange={(open) => open && loadProjects()}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent className="w-72">
        <div className="flex items-center gap-3">
          <img
            src={profile.avatar_url || DEFAULT_AVATAR}
            alt=""
            className="h-12 w-12 shrink-0 rounded-full border border-border object-cover"
          />
          <div className="min-w-0">
            <Link
              to={`/users/${profile.username}`}
              className="block truncate text-sm font-bold text-primary hover:underline"
            >
              @{profile.username}
            </Link>
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {profile.bio || "No description yet."}
            </p>
          </div>
        </div>
        {projects.length > 0 && (
          <div className="mt-3 grid grid-cols-4 gap-2">
            {projects.map((project) => (
              <Link
                key={project.id}
                to={`/projects/${project.id}`}
                aria-label={`View a project by ${profile.username}`}
                className="aspect-square overflow-hidden rounded-md border border-border"
              >
                <img src={project.thumbnail_url} alt="" className="h-full w-full object-cover" />
              </Link>
            ))}
          </div>
        )}
      </HoverCardContent>
    </HoverCard>
  );
}
