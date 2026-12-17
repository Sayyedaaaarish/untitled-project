/**
 * The atmosphere behind the hero: soft ice-blue light and a few floating
 * glass shapes.
 *
 * Everything is a gradient or a blurred layer, so the scene costs no
 * scripting and stays crisp on any screen. The floating pieces use the
 * existing drift animations, which are switched off for users who prefer
 * reduced motion.
 */
export function HeroAtmosphere() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* Ice-blue key light behind the headline. */}
      <div className="absolute inset-x-0 top-0 h-[46rem] bg-[radial-gradient(64rem_34rem_at_50%_-16rem,rgb(128_191_255/0.35),transparent_64%)]" />
      <div className="absolute left-[-12rem] top-[8rem] h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgb(181_232_255/0.55),transparent_68%)] blur-2xl" />
      <div className="absolute right-[-14rem] top-[18rem] h-[30rem] w-[30rem] rounded-full bg-[radial-gradient(circle,rgb(128_191_255/0.28),transparent_66%)] blur-2xl" />

      {/* A faint grid gives the white space some depth. */}
      <div className="absolute inset-x-0 top-0 h-[44rem] opacity-60 [background-image:linear-gradient(to_right,rgb(16_24_40/0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgb(16_24_40/0.045)_1px,transparent_1px)] [background-size:80px_80px] [mask-image:radial-gradient(70rem_30rem_at_50%_10%,black,transparent)]" />

      {/* Floating glass shapes. */}
      <div className="wealthos-float absolute left-[8%] top-[22%] hidden h-16 w-16 rounded-2xl border border-white/70 bg-gradient-to-br from-white/90 to-ice-100/70 shadow-[0_24px_60px_-30px_rgb(16_24_40/0.35)] backdrop-blur-md lg:block">
        <span className="absolute left-3 top-3 h-6 w-6 rounded-lg bg-gradient-to-br from-white/90 to-ice-300/80" />
      </div>
      <div
        className="wealthos-float absolute right-[10%] top-[30%] hidden h-24 w-24 rounded-full border border-white/70 bg-[radial-gradient(circle_at_32%_28%,white,rgb(181_232_255/0.75)_46%,rgb(128_191_255/0.55))] shadow-[0_30px_70px_-34px_rgb(16_24_40/0.4)] lg:block"
        style={{ animationDelay: "-3.5s" }}
      />
      <div
        className="wealthos-drift absolute left-[16%] top-[58%] hidden h-10 w-10 rounded-full bg-[radial-gradient(circle_at_34%_30%,white,rgb(128_191_255/0.7))] shadow-[0_18px_40px_-20px_rgb(61_147_232/0.6)] lg:block"
      />
      <div
        className="wealthos-float absolute right-[16%] top-[62%] hidden h-14 w-14 rounded-2xl border border-white/70 bg-gradient-to-br from-white/95 to-ice-200/80 shadow-[0_24px_60px_-30px_rgb(16_24_40/0.32)] backdrop-blur-md lg:block"
        style={{ animationDelay: "-6s" }}
      />
    </div>
  );
}
