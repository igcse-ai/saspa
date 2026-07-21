import { existsSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import logoImage from "../public/logo/logo-new.png";
import LifestyleScenes from "./components/LifestyleScenes";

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

function ImagePlaceholder({
  className = "",
  label,
}: {
  className?: string;
  label: string;
}) {
  return (
    <div
      role="img"
      aria-label={`Image placeholder: ${label}`}
      className={`landing-image-placeholder ${className}`}
    />
  );
}

const proofPoints = [
  {
    value: "12 years",
    detail: "of wall bed experience",
  },
  {
    value: "500+",
    detail: "wall beds installed across Kuwait",
  },
];

const roomConfigurations = [
  {
    number: "01",
    title: "Vertical",
    description: "A full bed that folds upward.",
    price: 225,
    label: "vertical wall bed shown closed and open",
  },
  {
    number: "02",
    title: "Horizontal",
    description: "Suited to wider walls and compact rooms.",
    price: 225,
    label: "horizontal wall bed shown closed and open",
  },
  {
    number: "03",
    title: "Simple",
    description: "A more affordable, lighter design.",
    price: 70,
    label: "simple wall bed shown closed and open",
  },
];

const cabinetDetails = [
  ["01", "Wardrobes", "Storage space for clothes."],
  ["02", "Shelves", "Storage space for books and objects."],
  ["03", "Upper cabinets", "Storage space above the bed."],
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
      "Vertical beds suit rooms with more wall height, horizontal beds work well across wider walls, and our Simple style offers a lighter, more affordable option.",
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
    question: "Can I preview the wall bed in my room?",
    answer:
      "Yes. Use the 3D room designer to enter your room dimensions and explore how a wall bed and cabinetry can fit your space.",
  },
  {
    question: "Can a wall bed work in a small room?",
    answer:
      "Yes. Wall beds are designed for rooms where a regular bed takes up too much floor space. The best style depends on the width, height, and layout of your room.",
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
  {
    question: "How do I get started?",
    answer:
      "Compare the three wall bed styles, preview the option you prefer, and use the 3D room designer to explore the layout before moving forward.",
  },
];

export default async function Home() {
  await connection();
  const landingImageSrc = getLandingImageSrc();

  return (
    <main className="relative flex-1 bg-background text-[#163328]">
      <section
        id="home"
        className="relative min-h-svh sm:h-svh sm:min-h-0 sm:overflow-hidden"
      >
        <aside
          aria-label="Delivery announcement"
          className="absolute inset-x-0 top-0 z-20 flex h-14 items-center justify-center bg-[#163328] px-4 text-center text-xs leading-tight font-medium text-[#f7f1e8] sm:h-12 sm:text-sm"
        >
          <span>🚚 Free delivery &amp; installation on all orders!</span>
        </aside>

        <div className="mx-auto flex min-h-svh w-full max-w-[1440px] flex-col px-5 py-5 sm:h-full sm:min-h-0 sm:px-8 sm:py-7 lg:px-14 lg:py-8">
          <header className="relative mt-10 flex h-11 shrink-0 items-center sm:mt-0 sm:h-12 sm:translate-y-12">
            <a
              href="#"
              aria-label="wallbeds.kw home"
              className="absolute left-[3.9px] hidden shrink-0 items-center sm:left-[4.9px] sm:flex md:left-[5.9px] lg:left-[6.9px]"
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

            <nav
              aria-label="Primary navigation"
              className="absolute right-0 flex items-center gap-3 text-xs leading-none font-medium sm:gap-5 sm:pl-12 md:gap-7 md:text-sm"
            >
              <a
                href="#possibilities"
                className="whitespace-nowrap py-2 underline decoration-[#8fa27f] decoration-2 underline-offset-4 transition-colors hover:text-[#6f8463]"
              >
                Shop
              </a>
              <a
                href="#cabinets"
                className="whitespace-nowrap py-2 underline decoration-[#8fa27f] decoration-2 underline-offset-4 transition-colors hover:text-[#6f8463]"
              >
                Book a measurement
              </a>
              <a
                href="#about"
                className="whitespace-nowrap py-2 underline decoration-[#8fa27f] decoration-2 underline-offset-4 transition-colors hover:text-[#6f8463]"
              >
                About us
              </a>
            </nav>
          </header>

          <section className="relative flex flex-1 items-center pt-4 pb-7 sm:pt-14 sm:pb-10 lg:pt-16 tablet-landscape:pt-6 tablet-landscape:pb-4 squarish-tablet:pt-6 squarish-tablet:pb-4">
            <div className="relative z-10 w-full max-w-[760px] tablet-landscape:max-w-[47%]">
              <h1 className="max-w-[680px] text-5xl leading-[0.98] font-medium text-balance sm:text-6xl md:text-7xl lg:text-8xl tablet-landscape:text-[clamp(3.75rem,7.3vw,4.5rem)] squarish-tablet:text-6xl">
                Make more
                <span className="block text-[#8fa27f]">Space.</span>
              </h1>

              <p className="mt-6 max-w-[440px] text-base leading-7 text-[#6f7667] sm:mt-8 sm:text-lg tablet-landscape:mt-5 squarish-tablet:mt-5">
                For rooms where a regular bed fills the floor.
              </p>

              <LandingImage
                imageSrc={landingImageSrc}
                sizes="(max-width: 1279px) 90vw, 0px"
                className="relative mx-auto mt-6 aspect-[3/2] w-full max-w-[21rem] max-[399px]:mt-5 max-[399px]:max-w-[18rem] sm:mt-7 sm:max-w-[29.5rem] md:max-w-[34.5rem] lg:max-w-[38.5rem] tablet-landscape:hidden squarish-tablet:mt-5 squarish-tablet:max-w-[min(30rem,49svh)] xl:hidden"
              />

              <div className="mx-auto mt-5 flex w-full max-w-[22rem] flex-wrap items-center justify-center gap-3 sm:mt-8 sm:max-w-[29rem] md:max-w-[34rem] lg:mt-10 lg:max-w-[38rem] tablet-landscape:mx-0 tablet-landscape:mt-5 tablet-landscape:max-w-none tablet-landscape:justify-start squarish-tablet:mt-5 xl:mx-0 xl:max-w-none xl:justify-start">
                <button
                  type="button"
                  className="rounded-full bg-[#163328] px-6 py-3.5 text-base font-semibold text-[#f7f1e8] transition-colors hover:bg-[#2a4a3e]"
                >
                  Shop wall beds
                </button>
              </div>
            </div>

            <LandingImage
              imageSrc={landingImageSrc}
              sizes="(min-width: 1536px) 590px, 530px"
              className="absolute right-0 top-1/2 hidden aspect-[3/2] w-[530px] -translate-y-1/2 tablet-landscape:block tablet-landscape:w-[47%] tablet-landscape:max-w-[530px] xl:block 2xl:right-4 2xl:w-[590px]"
            />
          </section>

          <div
            aria-hidden="true"
            className="h-[77px] shrink-0 sm:h-[85px]"
          />
        </div>
      </section>

      <section
        id="about"
        aria-label="What a wall bed is and our experience"
        className="relative flow-root px-5 pb-16 sm:px-8 sm:pb-20 lg:px-14 lg:pb-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 -top-16 sm:inset-x-8 sm:-top-20 lg:inset-x-14"
        >
          <div className="mx-auto max-w-[1440px] border-t border-[#7a563b]/35" />
        </div>

        <div className="mx-auto -mt-16 max-w-[1440px] pt-10 sm:-mt-20 sm:pt-12 lg:pt-14">
          <div className="border-b border-[#7a563b]/30 pb-8 sm:pb-10 min-[900px]:grid min-[900px]:grid-cols-[max-content_1fr] min-[900px]:items-end">
            <div className="w-fit max-w-full">
              <p className="max-w-[970px] text-2xl leading-[1.35] font-medium text-balance sm:text-3xl lg:text-4xl">
                Wall beds fold away,
                <span className="block">
                  instantly freeing up your floor space.
                </span>
              </p>

              <div className="mt-12 grid gap-y-7 sm:mt-16 min-[900px]:grid-cols-[max-content_max-content] min-[900px]:justify-between min-[900px]:gap-x-12">
                {proofPoints.map((point) => (
                  <article key={point.value} className="max-w-[28rem]">
                    <p className="text-base leading-snug font-medium text-[#6f7667] sm:text-lg min-[900px]:whitespace-nowrap lg:text-xl">
                      <span className="text-[#163328]">{point.value}</span>{" "}
                      <span className="text-sm sm:text-base lg:text-lg">
                        {point.detail}
                      </span>
                    </p>
                  </article>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="mt-7 inline-flex min-h-12 w-fit items-center rounded-full bg-[#163328] px-6 py-3 text-base font-semibold text-[#f7f1e8] transition-colors hover:bg-[#2a4a3e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#163328] focus-visible:ring-offset-4 min-[900px]:mt-0 min-[900px]:justify-self-end"
            >
              View our gallery
            </button>
          </div>
        </div>
      </section>

      <LifestyleScenes />

      <section
        id="possibilities"
        aria-labelledby="possibilities-heading"
        className="bg-[#e9dfd1] px-5 py-20 sm:px-8 sm:py-[6.5rem] lg:px-14 lg:py-[7.5rem]"
      >
        <div className="mx-auto max-w-[1440px]">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#7a563b] uppercase sm:text-sm">
            Styles
          </p>
          <h2
            id="possibilities-heading"
            className="mt-4 max-w-[760px] text-4xl leading-[1.06] font-medium sm:text-5xl lg:text-6xl"
          >
            Our Wall Bed Styles.
          </h2>

          <div className="mt-14 grid gap-x-7 gap-y-12 sm:mt-20 md:grid-cols-3 lg:gap-x-8">
            {roomConfigurations.map((room) => (
              <article key={room.number}>
                <ImagePlaceholder
                  label={room.label}
                  className="aspect-[4/3] w-full"
                />
                <div className="mt-5 grid grid-cols-[2.5rem_1fr] gap-3 border-t border-[#7a563b]/35 pt-4">
                  <span className="text-xs tracking-[0.16em] text-[#7a563b]">
                    {room.number}
                  </span>
                  <div>
                    <h3 className="text-xl font-medium sm:text-2xl">
                      {room.title}
                    </h3>
                    <p className="mt-3 text-[15px] leading-6 text-[#6f7667]">
                      {room.description}
                    </p>
                    <div className="mt-5 flex items-center justify-between gap-4">
                      <p className="text-xl font-semibold text-[#163328]">
                        <span className="sr-only">Price: </span>
                        KWD {room.price}
                      </p>
                      <button
                        type="button"
                        className="inline-flex min-h-10 shrink-0 items-center rounded-full bg-[#163328] px-5 py-2 text-sm font-semibold text-[#f7f1e8] transition-colors hover:bg-[#2a4a3e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#163328] focus-visible:ring-offset-3 focus-visible:ring-offset-[#e9dfd1]"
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
        className="px-5 py-24 sm:px-8 sm:py-32 lg:px-14 lg:py-40"
      >
        <div className="mx-auto grid max-w-[1440px] gap-14 md:grid-cols-12 md:items-center lg:gap-20">
          <div className="md:col-span-7">
            <ImagePlaceholder
              label="coordinated wall bed cabinetry with shelves and wardrobes"
              className="aspect-[5/4] w-full"
            />
          </div>

          <div className="md:col-span-5 lg:pl-4">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#7a563b] uppercase sm:text-sm">
              Cabinets and storage
            </p>
            <h2
              id="cabinets-heading"
              className="mt-6 max-w-[560px] text-4xl leading-[1.05] font-medium text-balance sm:text-5xl lg:text-6xl"
            >
              Add Custom Storage.
            </h2>
            <p className="mt-6 max-w-[450px] text-sm leading-6 text-[#6f7667] sm:text-base sm:leading-7">
              Add matching side cabinets, shelves, and wardrobes to make the most out of your room.
            </p>

            <div className="mt-10 border-t border-[#7a563b]/35">
              {cabinetDetails.map(([number, title, description]) => (
                <article
                  key={number}
                  className="grid grid-cols-[3rem_1fr] gap-4 border-b border-[#7a563b]/35 py-5 sm:grid-cols-[3.5rem_8rem_1fr]"
                >
                  <span className="text-xs tracking-[0.16em] text-[#8fa27f]">
                    {number}
                  </span>
                  <h3 className="text-sm font-medium">{title}</h3>
                  <p className="col-start-2 text-sm leading-6 text-[#6f7667] sm:col-start-auto">
                    {description}
                  </p>
                </article>
              ))}
            </div>

            <button
              type="button"
              className="mt-8 inline-flex min-h-10 items-center rounded-full bg-[#163328] px-5 py-2 text-sm font-semibold text-[#f7f1e8] transition-colors hover:bg-[#2a4a3e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#163328] focus-visible:ring-offset-3"
            >
              View details
            </button>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="faq-heading"
        className="bg-[#e9dfd1] px-5 pt-20 pb-10 text-[#163328] sm:px-8 sm:pt-24 sm:pb-12 lg:px-14 lg:pt-28 lg:pb-14"
      >
        <div className="mx-auto grid max-w-[1440px] gap-12 md:grid-cols-12 md:gap-10 lg:gap-16">
          <div className="md:col-span-4">
            <p className="text-xs font-semibold tracking-[0.2em] text-[#7a563b] uppercase sm:text-sm">
              FAQ
            </p>
            <h2
              id="faq-heading"
              className="mt-5 max-w-[420px] text-4xl leading-[1.06] font-medium text-balance sm:text-5xl lg:text-6xl"
            >
              Common questions.
            </h2>
          </div>

          <div className="border-t border-[#7a563b]/35 md:col-span-8">
            {faqItems.map((item) => (
              <details
                key={item.question}
                className="faq-item group border-b border-[#7a563b]/35"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-base font-medium marker:content-none sm:text-lg [&::-webkit-details-marker]:hidden">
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
        className="bg-[#163328] px-5 py-14 text-[#f7f1e8] sm:px-8 sm:py-16 lg:px-14 lg:py-20"
      >
        <div className="mx-auto grid max-w-[1440px] gap-10 md:grid-cols-12 md:items-end">
          <div className="md:col-span-8">
            <h2
              id="designer-heading"
              className="max-w-[760px] text-4xl leading-[1.05] font-medium sm:text-5xl lg:text-6xl"
            >
              Design your room in 3D.
            </h2>
            <p className="mt-5 max-w-[560px] text-sm leading-6 text-[#c8d6bf] sm:text-base">
              View how our wall beds and cabinets will fit your room.
            </p>
          </div>

          <div className="flex md:col-span-4 md:self-center md:justify-end">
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

      <footer className="border-t border-[#f7f1e8]/15 bg-[#163328] px-5 py-4 sm:px-8 lg:px-14">
        <div className="mx-auto grid max-w-[1440px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
          <a
            href="#home"
            aria-label="wallbeds.kw home"
            className="flex w-fit items-center text-[#f7f1e8]"
          >
            <Image
              src={logoImage}
              alt=""
              width={20}
              height={20}
              className="h-5 w-5 brightness-0 invert"
            />
          </a>

          <nav
            aria-label="Footer navigation"
            className="flex min-w-0 items-center justify-center gap-2 text-[0.6875rem] font-medium text-[#f7f1e8] sm:gap-6 sm:text-sm"
          >
            <a
              href="#possibilities"
              className="whitespace-nowrap underline decoration-[#8fa27f] decoration-2 underline-offset-4 transition-colors hover:text-[#c8d6bf]"
            >
              Shop
            </a>
            <a
              href="#cabinets"
              className="whitespace-nowrap underline decoration-[#8fa27f] decoration-2 underline-offset-4 transition-colors hover:text-[#c8d6bf]"
            >
              Book a measurement
            </a>
            <a
              href="#about"
              className="whitespace-nowrap underline decoration-[#8fa27f] decoration-2 underline-offset-4 transition-colors hover:text-[#c8d6bf]"
            >
              About us
            </a>
          </nav>

          <a
            href="#home"
            className="whitespace-nowrap text-[0.6875rem] font-medium text-[#f7f1e8] underline decoration-[#8fa27f] decoration-2 underline-offset-4 sm:text-xs"
          >
            Back to top
          </a>
        </div>
      </footer>

    </main>
  );
}
