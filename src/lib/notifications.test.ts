import { beforeEach, expect, it, vi } from "vitest";

const { from, rpc } = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from, rpc } }));
import { getUnreadNotificationCount, markAllNotificationsRead } from "./notifications";

beforeEach(() => vi.clearAllMocks());

it("counts only the signed-in user's unread notifications", async () => {
  const is = vi.fn().mockResolvedValue({ count: 4, error: null });
  const select = vi.fn().mockReturnValue({ is });
  from.mockReturnValue({ select });

  expect(await getUnreadNotificationCount()).toBe(4);
  expect(from).toHaveBeenCalledWith("notifications");
  expect(select).toHaveBeenCalledWith("id", { count: "exact", head: true });
  expect(is).toHaveBeenCalledWith("read_at", null);
});

it("marks all mail read through the protected database function", async () => {
  rpc.mockResolvedValue({ data: 3, error: null });
  expect(await markAllNotificationsRead()).toBe(3);
  expect(rpc).toHaveBeenCalledWith("mark_all_notifications_read");
});

it("does not hide a failed unread count", async () => {
  const is = vi.fn().mockResolvedValue({ count: null, error: new Error("Request failed") });
  from.mockReturnValue({ select: vi.fn().mockReturnValue({ is }) });
  await expect(getUnreadNotificationCount()).rejects.toThrow("Request failed");
});
