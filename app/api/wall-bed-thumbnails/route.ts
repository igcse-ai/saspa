import { readdir } from "node:fs/promises";
import path from "node:path";

import {
  HORIZONTAL_OVERBED_CABINET_OPTIONS,
  VERTICAL_WALL_BED_ASSETS,
  VERTICAL_WALL_BED_SIZE_OPTIONS,
  WALL_BED_CABINET_OPTIONS,
  WALL_BED_CABINET_PLACEMENT_OPTIONS,
  WALL_BED_ORIENTATION_OPTIONS,
} from "@/app/components/wall-beds/vertical-wall-bed/constants";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const THUMBNAIL_EXTENSIONS = new Set([
  ".avif",
  ".jpeg",
  ".jpg",
  ".png",
  ".webp",
]);

type ThumbnailFolder = {
  directory: string;
  id: string;
  url: string;
};

function createPublicUrl(folderUrl: string, filename: string) {
  return `${folderUrl}/${encodeURIComponent(filename)}`;
}

async function readImageFiles(directory: string) {
  try {
    const directoryEntries = await readdir(directory, {
      withFileTypes: true,
    });

    return directoryEntries
      .filter(
        (entry) =>
          entry.isFile() &&
          THUMBNAIL_EXTENSIONS.has(path.extname(entry.name).toLowerCase()),
      )
      .map((entry) => entry.name);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }

    throw error;
  }
}

function normalizeTitle(title: string) {
  return title.trim().toLocaleLowerCase();
}

async function getThumbnailGroup(
  folders: ThumbnailFolder[],
  titles: readonly string[],
) {
  const entries = await Promise.all(
    folders.map(async (folder) => {
      const filenames = await readImageFiles(folder.directory);
      const exactMatches = new Map<string, string>();
      const normalizedMatches = new Map<string, string>();

      filenames.forEach((filename) => {
        const title = path.parse(filename).name;

        if (!exactMatches.has(title)) {
          exactMatches.set(title, filename);
        }

        const normalizedTitle = normalizeTitle(title);

        if (!normalizedMatches.has(normalizedTitle)) {
          normalizedMatches.set(normalizedTitle, filename);
        }
      });

      const thumbnails = Object.fromEntries(
        titles.flatMap((title) => {
          const filename =
            exactMatches.get(title) ?? normalizedMatches.get(normalizeTitle(title));

          return filename
            ? [[title, createPublicUrl(folder.url, filename)]]
            : [];
        }),
      );

      return [folder.id, thumbnails] as const;
    }),
  );

  return Object.fromEntries(entries);
}

export async function GET() {
  const publicDirectory = path.join(process.cwd(), "public");
  const cabinetRootDirectory = path.join(publicDirectory, "thumbnails", "cabinets");
  const typeRootDirectory = path.join(publicDirectory, "thumbnails", "types");
  const cabinetTitles = [
    ...WALL_BED_CABINET_OPTIONS.map((option) => option.label),
    ...HORIZONTAL_OVERBED_CABINET_OPTIONS.map((option) => option.label),
  ];
  const typeTitles = VERTICAL_WALL_BED_SIZE_OPTIONS.map((option) => option.label);
  const cabinetFolders = WALL_BED_CABINET_PLACEMENT_OPTIONS.map((option) => ({
    directory: path.join(cabinetRootDirectory, option.id),
    id: option.id,
    url: `${VERTICAL_WALL_BED_ASSETS.cabinetThumbnailFolderUrl}/${option.id}`,
  }));
  const typeFolders = WALL_BED_ORIENTATION_OPTIONS.map((option) => ({
    directory: path.join(typeRootDirectory, option.id),
    id: option.id,
    url: `${VERTICAL_WALL_BED_ASSETS.typeThumbnailFolderUrl}/${option.id}`,
  }));

  const [cabinets, types] = await Promise.all([
    getThumbnailGroup(cabinetFolders, cabinetTitles),
    getThumbnailGroup(typeFolders, typeTitles),
  ]);

  return Response.json({
    cabinets,
    types,
  });
}
