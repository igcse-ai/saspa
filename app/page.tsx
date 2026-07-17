import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { LandingNav } from "./components/LandingNav";

const LANDING_IMAGE_DIR = "landing-hero";
const LANDING_IMAGE_EXTENSIONS = new Set([
  ".avif",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
]);
const LOGO_IMAGE_SRC = "/logo/logo-new.png";

function getVersionedLogoImageSrc() {
  try {
    const logoImagePath = join(
      process.cwd(),
      "public",
      "logo",
      "logo-new.png",
    );
    const version = createHash("sha256")
      .update(readFileSync(logoImagePath))
      .digest("hex")
      .slice(0, 12);

    return `${LOGO_IMAGE_SRC}?v=${version}`;
  } catch {
    return LOGO_IMAGE_SRC;
  }
}

const VERSIONED_LOGO_IMAGE_SRC = getVersionedLogoImageSrc();

const WALL_BED_PRODUCTS = [
  {
    name: "Vertical Standard",
    price: "190 KWD",
    thumbnailSrc: "/products/vertical-standard/thumbnail.svg",
  },
  {
    name: "Horizontal Standard",
    price: "190 KWD",
    thumbnailSrc: "/products/horizontal-standard/thumbnail.svg",
  },
  {
    name: "Bunk",
    price: "190 KWD",
    thumbnailSrc: "/products/bunk/thumbnail.svg",
  },
  {
    name: "Vertical Simple",
    price: "70 KWD",
    thumbnailSrc: "/products/vertical-simple/thumbnail.svg",
  },
  {
    name: "Horizontal Simple",
    price: "70 KWD",
    thumbnailSrc: "/products/horizontal-simple/thumbnail.svg",
  },
] as const;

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

function ProductCard({
  product,
}: {
  product: (typeof WALL_BED_PRODUCTS)[number];
}) {
  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-lg border border-[#d8dfd1] bg-[#fdfcf8] shadow-[0_12px_28px_rgba(48,72,59,0.08)]">
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#e3e6db] bg-white">
        <Image
          src={product.thumbnailSrc}
          alt=""
          fill
          sizes="(max-width: 639px) calc(100vw - 2.5rem), (max-width: 1023px) calc((100vw - 5rem) / 2), 360px"
          className="object-cover"
          unoptimized
        />
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="text-lg font-semibold leading-tight text-[#163328]">
          {product.name}
        </h3>
        <p className="mt-2 text-base font-bold text-[#163328]">
          {product.price}
        </p>
        <button
          type="button"
          className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-full bg-[#163328] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2a4a3e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8ca084] focus-visible:ring-offset-2 focus-visible:ring-offset-[#fdfcf8]"
        >
          Preview
        </button>
      </div>
    </article>
  );
}

export default async function Home() {
  await connection();
  const landingImageSrc = getLandingImageSrc();

  return (
    <main className="relative flex-1 bg-background text-[#163328]">
      <section id="home" className="relative h-svh overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[#7a563b]" />
        <div className="mx-auto flex h-full w-full max-w-[1440px] flex-col px-5 py-5 sm:px-8 sm:py-7 lg:px-14 lg:py-8">
          <header className="relative flex h-11 shrink-0 items-center justify-center sm:h-12">
            <a
              href="#"
              aria-label="wallbeds.kw home"
              className="absolute left-[3.9px] flex shrink-0 items-center sm:left-[4.9px] md:left-[5.9px] lg:left-[6.9px]"
            >
              <Image
                src={VERSIONED_LOGO_IMAGE_SRC}
                alt="wallbeds.kw logo"
                width={28}
                height={28}
                className="h-7 w-7 shrink-0 -translate-y-px"
                priority
                unoptimized
              />
            </a>

            <LandingNav />
          </header>

          <section className="relative flex flex-1 items-center pt-12 pb-8 sm:pt-14 sm:pb-10 lg:pt-16">
            <div className="relative z-10 w-full max-w-[760px]">
              <h1 className="max-w-[680px] text-5xl leading-[0.98] font-medium text-balance sm:text-6xl md:text-7xl lg:text-8xl">
                Make more
                <span className="block text-[#8fa27f]">Space.</span>
              </h1>

              <p className="mt-6 max-w-[440px] text-base leading-7 text-[#6f7667] sm:mt-8 sm:text-lg">
For rooms where a regular bed fills the floor.           </p>

              <LandingImage
                imageSrc={landingImageSrc}
                sizes="(max-width: 1279px) 90vw, 0px"
                className="relative mx-auto mt-7 aspect-[3/2] w-full max-w-[22rem] sm:max-w-[29rem] md:max-w-[34rem] lg:max-w-[38rem] xl:hidden"
              />

              <div className="mx-auto mt-6 flex w-full max-w-[22rem] flex-wrap items-center justify-center gap-3 sm:mt-8 sm:max-w-[29rem] md:max-w-[34rem] lg:mt-10 lg:max-w-[38rem] xl:mx-0 xl:max-w-none xl:justify-start">
                <Link
                  href="/build"
                  className="rounded-full bg-[#163328] px-5 py-3 text-sm font-semibold text-[#f7f1e8] transition-colors hover:bg-[#2a4a3e]"
                >
                  Build your wall bed
                </Link>
              </div>
            </div>

            <LandingImage
              imageSrc={landingImageSrc}
              sizes="500px"
              className="absolute right-0 top-1/2 hidden aspect-[3/2] w-[500px] -translate-y-1/2 xl:right-10 xl:block"
            />
          </section>

          <div
            id="wall-beds"
            aria-hidden="true"
            className="shrink-0 border-t border-[#7a563b]/35"
          />
          <p
            className="shrink-0 pt-12 text-center text-lg font-semibold tracking-[0.18em] text-[#7a563b] uppercase sm:pt-14 sm:text-xl"
          >
            Our wall bed collection
          </p>
        </div>
      </section>

      <section className="px-5 pt-8 pb-12 sm:px-8 sm:pt-10 sm:pb-14 lg:px-14 lg:pb-16">
        <div className="mx-auto w-full max-w-[1180px]">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6 lg:gap-6">
            {WALL_BED_PRODUCTS.map((product, index) => (
              <div
                key={product.name}
                className={`min-w-0 lg:col-span-2 ${
                  index === 3 ? "lg:col-start-2" : ""
                }`}
              >
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
