"use client";

import { useEffect, useState } from "react";

// Web3Forms access keys are public by design; NEXT_PUBLIC_WEB3FORMS_KEY lets deployments override it.
const WEB3FORMS_ACCESS_KEY =
  process.env.NEXT_PUBLIC_WEB3FORMS_KEY ||
  "54c8ded6-2d45-4771-94af-d2bcb502af33";

const STATUS_CLEAR_MS = 5000;

const DEVELOPER_INFO = {
  location: "Hyderabad, Telangana, India",
  email: "sridharnani080@gmail.com",
  github: "https://github.com/Sridhar7670",
  linkedin: "https://www.linkedin.com/in/sridhar-reddy-37b63a203/",
  instagram: "https://www.instagram.com/sridhar.rdy/",
};

export function Footer() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (status !== "success" && status !== "error") return undefined;
    const timeout = setTimeout(() => {
      setStatus("idle");
      setFeedback("");
    }, STATUS_CLEAR_MS);
    return () => clearTimeout(timeout);
  }, [status]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setFeedback("");

    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          message: message.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || "Could not send message.");
      }

      setStatus("success");
      setFeedback("Thank you! Your message has been sent successfully.");
      setName("");
      setEmail("");
      setPhone("");
      setMessage("");
    } catch (err) {
      setStatus("error");
      setFeedback(
        err instanceof Error
          ? err.message
          : "Oops! Something went wrong. Please try again later."
      );
    }
  }

  return (
    <footer className="mt-16 border-t border-white/[0.07] px-4 pt-12 pb-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1120px]">
        {/* Split-Panel Contact Card */}
        <div className="grid overflow-hidden rounded-[20px] border border-white/[0.09] shadow-[0_20px_50px_rgba(0,0,0,0.5)] lg:grid-cols-2">
          {/* Left Panel */}
          <div
            className="relative flex flex-col justify-between bg-[#0D0E22] p-7 sm:p-10 lg:p-12"
            style={{
              backgroundImage:
                "radial-gradient(circle at 10% 10%, rgba(109, 40, 217, 0.22), transparent 55%)",
            }}
          >
            <div>
              <h2 className="text-[28px] leading-tight font-bold tracking-tight text-[#A78BFA] sm:text-[32px]">
                Let&apos;s get in touch
              </h2>
              <p className="mt-4 max-w-md text-[15px] leading-[1.65] text-[#94A3B8]">
                Your interest means a lot to me. Thanks for visiting MindForge!
                Feel free to reach out if you have any questions, feedback, or
                just want to connect!
              </p>

              {/* Contact Details */}
              <div className="mt-8 space-y-4">
                <div className="flex items-center gap-3.5 text-[15px] text-[#CBD5E1]">
                  <svg
                    className="h-[18px] w-[18px] shrink-0 text-[#A78BFA]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span>{DEVELOPER_INFO.location}</span>
                </div>

                <div className="flex items-center gap-3.5 text-[15px] text-[#CBD5E1]">
                  <svg
                    className="h-[18px] w-[18px] shrink-0 text-[#A78BFA]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <a
                    href={`mailto:${DEVELOPER_INFO.email}`}
                    className="break-all transition-colors hover:text-white"
                  >
                    {DEVELOPER_INFO.email}
                  </a>
                </div>
              </div>
            </div>

            {/* Social Links */}
            <div className="mt-10">
              <h3 className="text-[17px] font-bold text-[#A78BFA]">
                Let&apos;s Connect:
              </h3>
              <div className="mt-4 flex items-center gap-[18px]">
                <a
                  href={DEVELOPER_INFO.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub profile"
                  className="text-[#22D3EE] transition-transform duration-150 hover:scale-[1.08] hover:text-white motion-reduce:hover:scale-100"
                >
                  <svg
                    className="h-[26px] w-[26px]"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                  </svg>
                </a>

                <a
                  href={DEVELOPER_INFO.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn profile"
                  className="text-[#22D3EE] transition-transform duration-150 hover:scale-[1.08] hover:text-white motion-reduce:hover:scale-100"
                >
                  <svg
                    className="h-[26px] w-[26px]"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
                  </svg>
                </a>

                <a
                  href={DEVELOPER_INFO.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram profile"
                  className="text-[#22D3EE] transition-transform duration-150 hover:scale-[1.08] hover:text-white motion-reduce:hover:scale-100"
                >
                  <svg
                    className="h-[26px] w-[26px]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* Right Panel */}
          <div className="relative border-t border-white/[0.08] bg-[#2B2175] p-7 sm:p-10 lg:border-t-0 lg:p-12">
            {/* Signature Left-Pointing Notch (Desktop) */}
            <div
              className="pointer-events-none absolute top-[44px] -left-[18px] hidden h-0 w-0 border-y-[16px] border-r-[18px] border-y-transparent border-r-[#2B2175] lg:block"
              aria-hidden="true"
            />

            {/* Decorative Translucent Circles (Top-Right) */}
            <div
              className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full bg-white/[0.06]"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute top-28 -right-8 h-28 w-28 rounded-full bg-white/[0.06]"
              aria-hidden="true"
            />

            <div className="relative z-10">
              <h2 className="text-2xl font-bold text-white">Contact me</h2>

              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                <div>
                  <label htmlFor="contact-name" className="sr-only">
                    Name
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    placeholder="Name"
                    aria-label="Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mf-contact-input h-[50px] w-full rounded-full border-[1.5px] border-white/[0.48] bg-[rgba(9,10,26,0.28)] px-[22px] text-sm text-white placeholder-white/[0.78] transition-all focus:border-white focus:bg-[rgba(9,10,26,0.45)] focus:shadow-[0_0_0_3px_rgba(167,139,250,0.28)] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className="sr-only">
                    E-Mail
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    placeholder="E-Mail"
                    aria-label="E-Mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mf-contact-input h-[50px] w-full rounded-full border-[1.5px] border-white/[0.48] bg-[rgba(9,10,26,0.28)] px-[22px] text-sm text-white placeholder-white/[0.78] transition-all focus:border-white focus:bg-[rgba(9,10,26,0.45)] focus:shadow-[0_0_0_3px_rgba(167,139,250,0.28)] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="contact-phone" className="sr-only">
                    Phone
                  </label>
                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    placeholder="Phone"
                    aria-label="Phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mf-contact-input h-[50px] w-full rounded-full border-[1.5px] border-white/[0.48] bg-[rgba(9,10,26,0.28)] px-[22px] text-sm text-white placeholder-white/[0.78] transition-all focus:border-white focus:bg-[rgba(9,10,26,0.45)] focus:shadow-[0_0_0_3px_rgba(167,139,250,0.28)] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="contact-message" className="sr-only">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    required
                    placeholder="Message"
                    aria-label="Message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="min-h-[140px] w-full resize-y rounded-[26px] border-[1.5px] border-white/[0.48] bg-[rgba(9,10,26,0.28)] px-[22px] py-4 text-sm text-white placeholder-white/[0.78] transition-all focus:border-white focus:bg-[rgba(9,10,26,0.45)] focus:shadow-[0_0_0_3px_rgba(167,139,250,0.28)] focus:outline-none"
                  />
                </div>

                {feedback && (
                  <div
                    role="status"
                    className={`rounded-2xl border px-4 py-2.5 text-sm ${
                      status === "success"
                        ? "border-[#34D399]/50 bg-[#34D399]/15 text-[#A7F3D0]"
                        : "border-[#F43F5E]/60 bg-[#F43F5E]/15 text-[#FECDD3]"
                    }`}
                  >
                    {feedback}
                  </div>
                )}

                <div className="pt-1">
                  <button
                    type="submit"
                    disabled={status === "submitting"}
                    className="inline-flex h-[48px] min-w-[160px] cursor-pointer items-center justify-center rounded-full bg-[#F8FAFC] px-9 text-[15px] font-bold text-[#231A63] transition-all hover:bg-[#EDE9FE] active:translate-y-[1px] active:bg-[#DDD6FE] focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-65 motion-reduce:active:translate-y-0"
                  >
                    {status === "submitting" ? "Sending..." : "Submit"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>

        {/* Footer Bottom */}
        <p className="mt-8 text-center text-xs text-[#64748B]">
          &copy; {new Date().getFullYear()} MindForge. Built with a calm mind.
        </p>
      </div>
    </footer>
  );
}
