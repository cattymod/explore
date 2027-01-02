CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid NOT NULL,
  actor_id uuid,
  kind text NOT NULL,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  href text NOT NULL DEFAULT '/',
  read_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their notifications"
ON public.notifications FOR SELECT
TO authenticated
USING (recipient_id = (select auth.uid()));

CREATE INDEX notifications_recipient_created_idx
ON public.notifications (recipient_id, created_at DESC, id DESC);

CREATE INDEX notifications_recipient_unread_idx
ON public.notifications (recipient_id, created_at DESC, id DESC)
WHERE read_at IS NULL;

CREATE OR REPLACE FUNCTION public.mark_all_notifications_read()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  updated_count integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not signed in';
  END IF;

  UPDATE public.notifications
  SET read_at = now()
  WHERE recipient_id = auth.uid()
    AND read_at IS NULL;

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.mark_all_notifications_read() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mark_all_notifications_read() TO authenticated;

CREATE OR REPLACE FUNCTION public.notify_project_like()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (recipient_id, kind, title, body, href)
  SELECT
    p.owner_id,
    'love',
    'New love',
    'Someone loved your project "' || p.name || '".',
    '/projects/' || p.id::text
  FROM public.projects p
  WHERE p.id = NEW.project_id
    AND p.owner_id IS NOT NULL;
  RETURN NEW;
END;
$$;

CREATE TRIGGER notify_project_like_after_insert
AFTER INSERT ON public.project_likes
FOR EACH ROW EXECUTE FUNCTION public.notify_project_like();

CREATE OR REPLACE FUNCTION public.notify_comment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  actor_label text;
BEGIN
  SELECT COALESCE('@' || p.username, 'Someone')
  INTO actor_label
  FROM public.profiles p
  WHERE p.user_id = NEW.user_id;
  actor_label := COALESCE(actor_label, 'Someone');

  IF NEW.project_id IS NOT NULL THEN
    INSERT INTO public.notifications (recipient_id, actor_id, kind, title, body, href)
    SELECT
      p.owner_id,
      NEW.user_id,
      'comment',
      'New comment',
      actor_label || ' commented on your project "' || p.name || '".',
      '/projects/' || p.id::text
    FROM public.projects p
    WHERE p.id = NEW.project_id
      AND p.owner_id IS NOT NULL
      AND p.owner_id <> NEW.user_id;
  ELSIF NEW.post_id IS NOT NULL THEN
    INSERT INTO public.notifications (recipient_id, actor_id, kind, title, body, href)
    SELECT
      post.user_id,
      NEW.user_id,
      'comment',
      'New comment',
      actor_label || ' commented on your post "' || post.title || '".',
      '/community/' || post.section
    FROM public.community_posts post
    WHERE post.id = NEW.post_id
      AND post.user_id <> NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER notify_comment_after_insert
AFTER INSERT ON public.comments
FOR EACH ROW EXECUTE FUNCTION public.notify_comment();

CREATE OR REPLACE FUNCTION public.notify_follow()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  actor_username text;
BEGIN
  IF NEW.follower_id = NEW.following_id THEN
    RETURN NEW;
  END IF;

  SELECT p.username INTO actor_username
  FROM public.profiles p
  WHERE p.user_id = NEW.follower_id;

  INSERT INTO public.notifications (recipient_id, actor_id, kind, title, body, href)
  VALUES (
    NEW.following_id,
    NEW.follower_id,
    'follow',
    'New follower',
    COALESCE('@' || actor_username, 'Someone') || ' started following you.',
    COALESCE('/users/' || actor_username, '/')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER notify_follow_after_insert
AFTER INSERT ON public.follows
FOR EACH ROW EXECUTE FUNCTION public.notify_follow();

REVOKE EXECUTE ON FUNCTION public.notify_project_like() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_comment() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_follow() FROM PUBLIC, anon, authenticated;

ALTER TABLE public.profiles ADD COLUMN banner_url text NOT NULL DEFAULT '';

CREATE OR REPLACE FUNCTION public.handle_deleted_community_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.collection_projects WHERE added_by = OLD.id;
  DELETE FROM public.comments WHERE user_id = OLD.id;
  DELETE FROM public.chat_messages WHERE user_id = OLD.id;
  DELETE FROM public.community_posts WHERE user_id = OLD.id;
  DELETE FROM public.collections WHERE owner_id = OLD.id;
  DELETE FROM public.projects WHERE owner_id = OLD.id OR user_id = OLD.id;
  DELETE FROM public.follows WHERE follower_id = OLD.id OR following_id = OLD.id;
  DELETE FROM public.scratch_identities WHERE user_id = OLD.id;
  DELETE FROM public.notifications WHERE recipient_id = OLD.id OR actor_id = OLD.id;
  RETURN OLD;
END;
$$;