import { beforeEach, expect, it, vi } from "vitest";

const { getUser, upload, getPublicUrl, storageFrom } = vi.hoisted(() => ({
  getUser: vi.fn(),
  upload: vi.fn(),
  getPublicUrl: vi.fn(),
  storageFrom: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getUser }, storage: { from: storageFrom } },
}));
import { uploadProfileBanner } from "./profiles";

beforeEach(() => {
  vi.clearAllMocks();
  storageFrom.mockReturnValue({ upload, getPublicUrl });
  getUser.mockResolvedValue({ data: { user: { id: "user-1" } } });
  upload.mockResolvedValue({ error: null });
  getPublicUrl.mockReturnValue({ data: { publicUrl: "https://cdn.example/banner.png" } });
});

it("uploads a banner under the signed-in user's banner folder", async () => {
  const file = new File(["image"], "Banner.PNG", { type: "image/png" });
  expect(await uploadProfileBanner(file)).toBe("https://cdn.example/banner.png");
  expect(storageFrom).toHaveBeenCalledWith("project-thumbnails");
  expect(upload).toHaveBeenCalledWith(expect.stringMatching(/^banners\/user-1\/.+\.png$/), file);
});

it("rejects non-image banner files before uploading", async () => {
  await expect(uploadProfileBanner(new File(["text"], "notes.txt", { type: "text/plain" }))).rejects.toThrow("Choose an image file");
  expect(upload).not.toHaveBeenCalled();
});
