import { existsSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import logoImage from "../public/logo/logo-new.png";

const LANDING_IMAGE_DIR = "landing-hero";
const LANDING_IMAGE_EXTENSIONS = new Set([
  ".avif",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
]);

function getLandingImageSrc() {
  const imageDirectory = join(process.cwd(), "public", LANDING_IMAGE_DIR);

  if (!existsSync(imageDirectory)) {
    return null;
  }

  const imageFile = readdirSync(imageDirectory)
    .filter((fileName) =>
      LANDING_IMAGE_EXTENSIONS.has(extname(fileName).toLowerCase()),
    )
    .sort((a, b) => a.localeCompare(b))[0];

  return imageFile ? `/${LANDING_IMAGE_DIR}/${imageFile}` : null;
}

function LandingImage({
  className,
  imageSrc,
  sizes,
}: {
  className: string;
  imageSrc: string | null;
  sizes: string;
}) {
  return (
    <div
      aria-label="Reserved space for a horizontal product detail"
      className={`overflow-hidden rounded-md bg-white ${className}`}
    >
      {imageSrc ? (
        <Image
          src={imageSrc}
          alt="wallbeds.kw wall bed detail"
          fill
          sizes={sizes}
          className="object-cover"
        />
      ) : null}
    </div>
  );
}

export default async function Home() {
  await connection();
  const landingImageSrc = getLandingImageSrc();

  return (
    <main className="relative flex-1 bg-background text-[#163328]">
      <section id="home" className="relative h-svh overflow-hidden">
        <aside
          aria-label="3D room designer announcement"
          className="absolute inset-x-0 top-0 z-20 flex h-14 items-center justify-center bg-[#163328] px-4 text-center text-[0.68rem] leading-tight font-medium text-[#f7f1e8] sm:h-10 sm:text-xs"
        >
          <span>Design your room in 3d with our wall beds and cabinets</span>
          <Link
            href="/design"
            className="ml-2 shrink-0 font-semibold underline decoration-[#8fa27f] decoration-2 underline-offset-4 transition-colors hover:text-[#c8d6bf] focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c8d6bf]"
          >
            Start desinging
          </Link>
        </aside>

        <div className="mx-auto flex h-full w-full max-w-[1440px] flex-col px-5 py-5 sm:px-8 sm:py-7 lg:px-14 lg:py-8">
          <header className="relative flex h-11 shrink-0 translate-y-14 items-center sm:h-12 sm:translate-y-10">
            <a
              href="#"
              aria-label="wallbeds.kw home"
              className="absolute left-[3.9px] flex shrink-0 items-center sm:left-[4.9px] md:left-[5.9px] lg:left-[6.9px]"
            >
              <Image
                src={logoImage}
                alt="wallbeds.kw logo"
                width={28}
                height={28}
                className="h-7 w-7 shrink-0 -translate-y-px"
                preload
              />
            </a>
          </header>

          <section className="relative flex flex-1 items-center pt-12 pb-8 sm:pt-14 sm:pb-10 lg:pt-16">
            <div className="relative z-10 w-full max-w-[760px]">
              <h1 className="max-w-[680px] text-5xl leading-[0.98] font-medium text-balance sm:text-6xl md:text-7xl lg:text-8xl">
                Make more
                <span className="block text-[#8fa27f]">Space.</span>
              </h1>

              <p className="mt-6 max-w-[440px] text-base leading-7 text-[#6f7667] sm:mt-8 sm:text-lg">
                For rooms where a regular bed fills the floor.
              </p>

              <LandingImage
                imageSrc={landingImageSrc}
                sizes="(max-width: 1279px) 90vw, 0px"
                className="relative mx-auto mt-7 aspect-[3/2] w-full max-w-[22rem] sm:max-w-[29rem] md:max-w-[34rem] lg:max-w-[38rem] xl:hidden"
              />

              <div className="mx-auto mt-6 flex w-full max-w-[22rem] flex-wrap items-center justify-center gap-3 sm:mt-8 sm:max-w-[29rem] md:max-w-[34rem] lg:mt-10 lg:max-w-[38rem] xl:mx-0 xl:max-w-none xl:justify-start">
                <button
                  type="button"
                  className="rounded-full bg-[#163328] px-5 py-3 text-sm font-semibold text-[#f7f1e8] transition-colors hover:bg-[#2a4a3e]"
                >
                  Shop wall beds
                </button>
              </div>
            </div>

            <LandingImage
              imageSrc={landingImageSrc}
              sizes="500px"
              className="absolute right-0 top-1/2 hidden aspect-[3/2] w-[500px] -translate-y-1/2 xl:right-10 xl:block"
            />
          </section>

          <div
            aria-hidden="true"
            className="h-[77px] shrink-0 border-t border-[#7a563b]/35 sm:h-[85px]"
          />
        </div>
      </section>
    </main>
  );
}
