import { readdir } from "node:fs/promises";
import path from "node:path";

import { VERTICAL_WALL_BED_ASSETS } from "@/app/components/wall-beds/vertical-wall-bed/constants";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const BED_TEXTURE_DIRECTORY = path.join(
  process.cwd(),
  "public",
  "textures",
  "bed",
);
const BED_TEXTURE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function createBedTextureUrl(filename: string) {
  return `${VERTICAL_WALL_BED_ASSETS.bedTextureFolderUrl}/${encodeURIComponent(
    filename,
  )}`;
}

export async function GET() {
  const directoryEntries = await readdir(BED_TEXTURE_DIRECTORY, {
    withFileTypes: true,
  });
  const textures = directoryEntries
    .filter((entry) => {
      if (!entry.isFile()) {
        return false;
      }

      return BED_TEXTURE_EXTENSIONS.has(path.extname(entry.name).toLowerCase());
    })
    .map((entry) => ({
      id: entry.name,
      name: entry.name,
      url: createBedTextureUrl(entry.name),
    }))
    .sort((first, second) => first.name.localeCompare(second.name));

  return Response.json({ textures });
}
