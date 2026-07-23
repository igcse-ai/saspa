import { existsSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import logoImage from "../public/logo/logo-new.png";
import InstalledWorkCarousel from "./components/InstalledWorkCarousel";
import LifestyleScenes from "./components/LifestyleScenes";
import SiteHeader from "./components/SiteHeader";

const LANDING_IMAGE_ROOT = "landing-page";
const LANDING_IMAGE_EXTENSIONS = new Set([
  ".avif",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
]);

function getLandingImageSrc(...directorySegments: string[]) {
  const imageDirectory = join(
    process.cwd(),
    "public",
    LANDING_IMAGE_ROOT,
    ...directorySegments,
  );

  if (!existsSync(imageDirectory)) {
    return null;
  }

  const imageFile = readdirSync(imageDirectory)
    .filter((fileName) =>
      LANDING_IMAGE_EXTENSIONS.has(extname(fileName).toLowerCase()),
    )
    .sort((a, b) => a.localeCompare(b))[0];

  return imageFile
    ? `/${[LANDING_IMAGE_ROOT, ...directorySegments, imageFile].join("/")}`
    : null;
}

function LandingImage({
  alt,
  className,
  imageSrc,
  sizes,
}: {
  alt: string;
  className: string;
  imageSrc: string | null;
  sizes: string;
}) {
  return (
    <div
      role={imageSrc ? undefined : "img"}
      aria-label={imageSrc ? undefined : `Image placeholder: ${alt}`}
      className={`landing-image-placeholder ${className}`}
    >
      {imageSrc ? (
        <Image
          src={imageSrc}
          alt={alt}
          fill
          sizes={sizes}
          className="object-cover"
        />
      ) : null}
    </div>
  );
}

const roomConfigurations = [
  {
    number: "01",
    title: "Vertical",
    price: 225,
    label: "vertical wall bed shown closed and open",
    imageFolder: "01-vertical-wall-bed",
  },
  {
    number: "02",
    title: "Horizontal",
    price: 225,
    label: "horizontal wall bed shown closed and open",
    imageFolder: "02-horizontal-wall-bed",
  },
  {
    number: "03",
    title: "Simple",
    price: 70,
    label: "simple wall bed shown closed and open",
    imageFolder: "03-simple-wall-bed",
  },
  {
    number: "04",
    title: "Bunk",
    price: 225,
    label: "bunk wall bed shown closed and open",
    imageFolder: "04-bunk-wall-bed",
  },
];

const lifestyleSceneImageFolders = [
  "01-home-gym",
  "02-gathering-space",
  "03-movie-night",
  "04-walk-in-wardrobe",
  "05-staff-room",
];

const installationImageFolders = [
  "01-master-bedroom-queen-vertical-two-shelves",
  "02-kids-bedroom-twin-horizontal-upper-cabinet",
  "03-staff-bedroom-horizontal-simple-shelf",
  "04-guest-bedroom-queen-vertical-twin-horizontal-upper-cabinet",
  "05-staff-bedroom-single-horizontal-wardrobe",
  "06-spare-bedroom-twin-vertical-two-wardrobes",
  "07-master-bedroom-queen-horizontal-upper-cabinet-wardrobe",
  "08-spare-bedroom-vertical-simple-three-shelves",
  "09-kids-bedroom-two-twin-horizontal-shared-wardrobe",
  "10-guest-bedroom-single-vertical-wardrobe-shelf",
];

const shopMenuImageFolders = [
  "01-wall-beds",
  "02-cabinetry",
  "03-mattresses",
];

const cabinetDetails = [
  ["01", "Wardrobes", "Storage for clothes."],
  ["02", "Shelves", "Storage for books and objects."],
  ["03", "Upper cabinets", "Storage above the bed."],
];

const faqItems = [
  {
    question: "What is a wall bed?",
    answer:
      "A wall bed folds away when it is not in use, giving the room back its open floor space while keeping a full sleeping surface ready when needed.",
  },
  {
    question: "Which wall bed style should I choose?",
    answer:
      "Vertical beds suit rooms with more wall height, horizontal beds work well across wider walls, our Simple style offers a lighter, more affordable option, and Bunk provides two sleeping levels in one unit.",
  },
  {
    question: "Can I add cabinets and storage?",
    answer:
      "Yes. Matching wardrobes, shelves, and upper cabinets can be planned alongside your wall bed to make better use of the surrounding wall.",
  },
  {
    question: "Are delivery and installation included?",
    answer:
      "Yes. Delivery and professional installation are included with every order.",
  },
  {
    question: "Is there a warranty?",
    answer: "Yes. The wall bed mechanism is covered by a one-year warranty.",
  },
  {
    question: "What should I measure before choosing a style?",
    answer:
      "Measure the room and available wall, including its width and height. Note nearby doors, windows, and fixed features so the bed has enough space to open comfortably.",
  },
  {
    question: "What makes the Simple wall bed different?",
    answer:
      "The Simple style uses a lighter, more affordable design while still giving you the main benefit of folding the bed away to free the floor.",
  },
  {
    question: "Can I combine different storage options?",
    answer:
      "Yes. Wardrobes, shelves, and upper cabinets can be combined around the wall bed according to your available wall space and storage needs.",
  },
];

export default async function Home() {
  await connection();
  const landingImageSrc = getLandingImageSrc("hero-wall-bed-detail");
  const lifestyleSceneImageSrcs = lifestyleSceneImageFolders.map((folder) =>
    getLandingImageSrc("lifestyle-scenes", folder),
  );
  const installationImageSrcs = installationImageFolders.map((folder) =>
    getLandingImageSrc("recent-installations", folder),
  );
  const shopMenuImageSrcs = shopMenuImageFolders.map((folder) =>
    getLandingImageSrc("shop-menu-previews", folder),
  );

  return (
    <>
      <SiteHeader shopPreviewImageSrcs={shopMenuImageSrcs} />

      <main className="relative flex-1 bg-background text-[#163328]">
      <section
        id="home"
        className="mt-[6.25rem] flex min-h-[calc(100svh-6.25rem)] scroll-mt-[6.25rem] flex-col"
      >
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-5 py-8 sm:px-8 sm:py-10 lg:px-10 lg:py-12 wide-desktop-landscape:px-14 wide-desktop-landscape:py-14">
          <section className="grid flex-1 content-center items-center gap-x-12 gap-y-8 sm:gap-y-10 min-[60rem]:grid-cols-[minmax(0,0.95fr)_minmax(18rem,1.05fr)] min-[60rem]:gap-y-0 wide-desktop-landscape:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] wide-desktop-landscape:gap-x-16">
            <div className="contents min-[60rem]:col-start-1 min-[60rem]:row-start-1 min-[60rem]:block min-[60rem]:w-full min-[60rem]:max-w-[760px]">
              <div className="order-1 w-full max-w-[760px]">
                <h1 className="max-w-[680px] text-5xl leading-[0.98] font-medium text-balance sm:text-[3.5rem] min-[60rem]:text-[clamp(3.25rem,6vw,4.25rem)] wide-desktop-landscape:text-[clamp(4.5rem,6.5vw,6rem)]">
                  Make more
                  <span className="block text-[#8fa27f]">Space.</span>
                </h1>

                <p className="mt-6 max-w-[440px] text-base leading-7 text-[#6f7667] sm:text-lg">
                  For rooms where a regular bed fills the floor.
                </p>
              </div>

              <div className="order-3 w-full max-w-[440px] min-[60rem]:mt-8 wide-desktop-landscape:mt-9">
                <article>
                  <p className="text-xl leading-none font-semibold text-[#163328] sm:text-2xl">
                    13 years
                  </p>
                  <p className="mt-2 max-w-[11rem] text-xs leading-5 text-[#6f7667] sm:text-sm">
                    of wall bed experience
                  </p>
                </article>

                <button
                  type="button"
                  className="mx-auto mt-7 block rounded-full bg-[#163328] px-6 py-3.5 text-base font-semibold text-[#f7f1e8] transition-colors hover:bg-[#2a4a3e] min-[60rem]:mx-0"
                >
                  Shop wall beds
                </button>
              </div>
            </div>

            <div className="order-2 w-full max-w-[34rem] justify-self-center min-[60rem]:order-none min-[60rem]:col-start-2 min-[60rem]:row-start-1 min-[60rem]:max-w-[40rem] min-[60rem]:justify-self-end wide-desktop-landscape:max-w-[44rem]">
              <LandingImage
                alt="wallbeds.kw wall bed detail"
                imageSrc={landingImageSrc}
                sizes="(max-width: 959px) min(100vw - 2.5rem, 544px), (max-width: 1279px) 48vw, 704px"
                className="relative aspect-[4/3] w-full"
              />
            </div>
          </section>
        </div>
      </section>

      <div aria-hidden="true" className="px-5 sm:px-8 lg:px-10 wide-desktop-landscape:px-14">
        <div className="mx-auto max-w-[1440px] border-t border-[#7a563b]/35" />
      </div>

      <LifestyleScenes imageSrcs={lifestyleSceneImageSrcs} />

      <section
        id="possibilities"
        aria-labelledby="possibilities-heading"
        className="bg-[#e9dfd1] px-5 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24 wide-desktop-landscape:px-14"
      >
        <div className="mx-auto max-w-[1440px]">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#7a563b] uppercase sm:text-sm">
            Styles
          </p>
          <h2
            id="possibilities-heading"
            className="mt-3 max-w-[760px] text-4xl leading-[1.06] font-medium sm:text-[2.75rem] wide-desktop-landscape:text-6xl"
          >
            Our Wall Bed Styles.
          </h2>

          <div className="mt-10 grid gap-x-7 gap-y-9 min-[46rem]:mt-12 min-[46rem]:grid-cols-2 min-[62rem]:grid-cols-3 wide-desktop-landscape:grid-cols-4 wide-desktop-landscape:gap-x-8">
            {roomConfigurations.map((room) => (
              <article
                key={room.number}
                id={`${room.title.toLowerCase()}-wall-beds`}
                className="scroll-mt-28"
              >
                <LandingImage
                  alt={room.label}
                  imageSrc={getLandingImageSrc(
                    "wall-bed-styles",
                    room.imageFolder,
                  )}
                  sizes="(max-width: 735px) calc(100vw - 2.5rem), (max-width: 991px) 45vw, (max-width: 1279px) 30vw, 22vw"
                  className="aspect-square w-full"
                />
                <div className="mt-4 grid grid-cols-[2.5rem_1fr] gap-3 border-t border-[#7a563b]/35 pt-3">
                  <span className="text-xs tracking-[0.16em] text-[#7a563b]">
                    {room.number}
                  </span>
                  <div>
                    <h3 className="text-xl font-medium sm:text-2xl">
                      {room.title}
                    </h3>
                    <div className="mt-4 flex items-center justify-between gap-4">
                      <p className="text-xl font-semibold text-[#163328]">
                        <span className="sr-only">Price: </span>
                        KWD {room.price}
                      </p>
                      <button
                        type="button"
                        className="inline-flex min-h-10 shrink-0 items-center rounded-full bg-[#163328] px-4 py-2 text-sm font-semibold text-[#f7f1e8] transition-colors hover:bg-[#2a4a3e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#163328] focus-visible:ring-offset-3 focus-visible:ring-offset-[#e9dfd1]"
                      >
                        View details
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        id="cabinets"
        aria-labelledby="cabinets-heading"
        className="px-5 py-20 sm:px-8 sm:py-24 lg:px-10 lg:py-28 wide-desktop-landscape:px-14 wide-desktop-landscape:py-40"
      >
        <div className="mx-auto grid max-w-[1440px] gap-10 sm:gap-12 min-[60rem]:grid-cols-[minmax(0,1.2fr)_minmax(18rem,0.8fr)] min-[60rem]:items-center wide-desktop-landscape:grid-cols-[1.35fr_1fr] wide-desktop-landscape:gap-20">
          <div>
            <LandingImage
              alt="coordinated wall bed cabinetry with shelves and wardrobes"
              imageSrc={getLandingImageSrc("cabinetry-feature")}
              sizes="(max-width: 959px) calc(100vw - 2.5rem), 58vw"
              className="aspect-[4/3] w-full min-[60rem]:aspect-square wide-desktop-landscape:aspect-[4/3]"
            />
          </div>

          <div className="min-[60rem]:pl-2 wide-desktop-landscape:pl-4">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#7a563b] uppercase sm:text-sm">
              Cabinets and storage
            </p>
            <h2
              id="cabinets-heading"
              className="mt-6 max-w-[560px] text-4xl leading-[1.05] font-medium text-balance sm:text-[2.75rem] wide-desktop-landscape:text-6xl"
            >
              Add Custom Storage.
            </h2>
            <p className="mt-6 max-w-[450px] text-[15px] leading-6 text-[#6f7667] sm:text-[17px] sm:leading-7">
              Add matching side cabinets, shelves, and wardrobes to make the most out of your room.
            </p>

            <div className="mt-10 border-t border-[#7a563b]/35">
              {cabinetDetails.map(([number, title, description]) => (
                <article
                  key={number}
                  className="grid grid-cols-[3rem_1fr] gap-4 border-b border-[#7a563b]/35 py-5 min-[72rem]:grid-cols-[3.5rem_8.5rem_1fr]"
                >
                  <span className="text-[0.8125rem] tracking-[0.16em] text-[#8fa27f]">
                    {number}
                  </span>
                  <h3 className="text-[15px] font-medium">{title}</h3>
                  <p className="col-start-2 text-[15px] leading-6 text-[#6f7667] min-[72rem]:col-start-auto">
                    {description}
                  </p>
                </article>
              ))}
            </div>

            <button
              type="button"
              className="mt-8 inline-flex min-h-11 items-center rounded-full bg-[#163328] px-6 py-2.5 text-[0.9375rem] font-semibold text-[#f7f1e8] transition-colors hover:bg-[#2a4a3e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#163328] focus-visible:ring-offset-3"
            >
              Shop cabinetry
            </button>
          </div>
        </div>
      </section>

      <section
        id="gallery"
        aria-labelledby="gallery-heading"
        className="bg-[#b6c3ad] px-5 py-20 text-[#163328] sm:px-8 sm:py-24 lg:px-10 lg:py-28 wide-desktop-landscape:px-14 wide-desktop-landscape:py-40"
      >
        <InstalledWorkCarousel imageSrcs={installationImageSrcs} />
      </section>

      <section
        aria-labelledby="faq-heading"
        className="bg-background px-5 pt-20 pb-10 text-[#163328] sm:px-8 sm:pt-20 sm:pb-12 lg:px-10 lg:pt-24 lg:pb-14 wide-desktop-landscape:px-14 wide-desktop-landscape:pt-28"
      >
        <div className="mx-auto grid max-w-[1440px] gap-12 min-[60rem]:grid-cols-[minmax(14rem,0.65fr)_minmax(0,1.35fr)] min-[60rem]:gap-12 wide-desktop-landscape:gap-16">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-[#7a563b] uppercase sm:text-sm">
              FAQ
            </p>
            <h2
              id="faq-heading"
              className="mt-5 max-w-[420px] text-4xl leading-[1.06] font-medium text-balance sm:text-[2.75rem] wide-desktop-landscape:text-6xl"
            >
              Common questions.
            </h2>
          </div>

          <div className="border-t border-[#7a563b]/35">
            {faqItems.map((item) => (
              <details
                key={item.question}
                className="faq-item group border-b border-[#7a563b]/35"
              >
                <summary className="flex cursor-default list-none items-center justify-between gap-6 py-6 text-base font-medium marker:content-none sm:text-lg [&::-webkit-details-marker]:hidden">
                  <span>{item.question}</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="none"
                    className="h-5 w-5 shrink-0 transition-transform duration-200 group-open:rotate-180"
                  >
                    <path
                      d="m4.5 7.5 5.5 5 5.5-5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </summary>
                <p className="max-w-[720px] pr-10 pb-6 text-sm leading-7 text-[#5f685e] sm:text-base">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section
        id="designer"
        aria-labelledby="designer-heading"
        className="bg-[#163328] px-5 py-14 text-[#f7f1e8] sm:px-8 sm:py-16 lg:px-10 lg:py-20 wide-desktop-landscape:px-14"
      >
        <div className="mx-auto grid max-w-[1440px] gap-8 min-[60rem]:grid-cols-[minmax(0,1fr)_auto] min-[60rem]:items-center">
          <div>
            <h2
              id="designer-heading"
              className="max-w-[760px] text-4xl leading-[1.05] font-medium sm:text-[2.75rem] wide-desktop-landscape:text-6xl"
            >
              Design your room in 3D.
            </h2>
            <p className="mt-5 max-w-[560px] text-sm leading-6 text-[#c8d6bf] sm:text-base">
              View how our wall beds and cabinets will fit your room.
            </p>
          </div>

          <div className="flex min-[60rem]:justify-end">
            <Link
              href="/design"
              className="inline-flex min-h-12 w-fit items-center gap-3 rounded-full bg-[#f7f1e8] px-6 py-3 text-sm font-semibold text-[#163328] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f7f1e8] focus-visible:ring-offset-4 focus-visible:ring-offset-[#163328]"
            >
              Start designing
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                className="h-4 w-4 shrink-0"
              >
                <path
                  d="m7.5 4.5 5 5.5-5 5.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#f7f1e8]/15 bg-[#163328] px-5 py-5 sm:px-8 lg:px-10 wide-desktop-landscape:px-14">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex items-center justify-between gap-4">
            <a
              href="#home"
              aria-label="wallbeds.kw home"
              className="flex w-fit shrink-0 items-center gap-2 text-[#f7f1e8]"
            >
              <Image
                src={logoImage}
                alt=""
                width={18}
                height={18}
                className="h-[1.125rem] w-[1.125rem] brightness-0 invert"
              />
              <span className="text-sm font-semibold tracking-[-0.02em]">
                wallbeds.kw
              </span>
            </a>

            <nav
              aria-label="Footer navigation"
              className="hidden min-w-0 items-center justify-center gap-3 text-[0.8125rem] font-medium text-[#f7f1e8] wide-desktop-landscape:flex wide-desktop-landscape:gap-4 wide-desktop-landscape:text-sm"
            >
              {["Shop", "Our work", "Book a measurement"].map(
                (label, index, labels) => (
                  <span key={label} className="contents">
                    <button
                      type="button"
                      className="whitespace-nowrap transition-colors hover:text-[#c8d6bf]"
                    >
                      {label}
                    </button>
                    {index < labels.length - 1 ? (
                      <span
                        aria-hidden="true"
                        className="h-5 w-px shrink-0 bg-[#f7f1e8]/25"
                      />
                    ) : null}
                  </span>
                ),
              )}
            </nav>

            <a
              href="tel:+96596923300"
              className="shrink-0 whitespace-nowrap text-[0.6875rem] font-medium text-[#f7f1e8] underline decoration-[#8fa27f] decoration-2 underline-offset-4 sm:text-sm"
            >
              +965 9692 3300
            </a>
          </div>

          <nav
            aria-label="Mobile footer navigation"
            className="mt-5 flex items-center justify-center gap-4 border-t border-[#f7f1e8]/15 pt-4 text-sm font-medium text-[#f7f1e8] wide-desktop-landscape:hidden"
          >
            <button type="button" className="transition-colors hover:text-[#c8d6bf]">
              Shop
            </button>
            <span
              aria-hidden="true"
              className="h-5 w-px shrink-0 bg-[#f7f1e8]/25"
            />
            <button type="button" className="transition-colors hover:text-[#c8d6bf]">
              Book a measurement
            </button>
          </nav>
        </div>
      </footer>

      </main>
    </>
  );
}
