import { Manrope } from "next/font/google";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["500"],
});

export default function Home() {
  return (
    <main className="min-h-svh flex-1 bg-background px-6 pt-6 sm:px-10 sm:pt-8 lg:px-16 lg:pt-10">
      <img
        alt="Wallbeds.kw"
        className="mx-auto mb-2 h-auto w-6 sm:mb-3 sm:w-7 lg:mb-4 lg:w-8"
        src="/logo/logo.png"
      />
      <h1
        className={`${manrope.className} mx-auto max-w-5xl text-center text-5xl font-medium leading-[1.05] text-[#22352b] sm:text-6xl md:text-7xl lg:text-8xl`}
        style={{ letterSpacing: "-0.05em" }}
      >
        Make more room.
      </h1>
    </main>
  );
}
