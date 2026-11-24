import { ArrowUpRight, Mail, MessageCircle } from "lucide-react";
import type { ComponentType } from "react";
import { AnimatedSection } from "@/components/shared/AnimatedSection";
import { PageNav } from "@/components/shared/PageNav";
import { GithubIcon, InstagramIcon, LinkedinIcon } from "@/components/ui/icons";

const channels: {
  label: string;
  value: string;
  href: string;
  icon: ComponentType<{ size?: number; className?: string }>;
}[] = [
  {
    label: "Email",
    value: "satriadjimukti@gmail.com",
    href: "mailto:satriadjimukti@gmail.com",
    icon: Mail,
  },
  {
    label: "WhatsApp",
    value: "+62 821-1291-1285",
    href: "https://wa.me/6282112911285",
    icon: MessageCircle,
  },
  {
    label: "LinkedIn",
    value: "muhammad-satriadji-mukti",
    href: "https://www.linkedin.com/in/muhammad-satriadji-mukti-4ab667422/",
    icon: LinkedinIcon,
  },
  {
    label: "GitHub",
    value: "BOBSAPOEI",
    href: "https://github.com/BOBSAPOEI",
    icon: GithubIcon,
  },
  {
    label: "Instagram",
    value: "@satriadjii",
    href: "https://instagram.com/satriadjii",
    icon: InstagramIcon,
  },
];

export function Contact() {
  return (
    <section
      id="contact"
      className="relative flex min-h-svh flex-col justify-center overflow-hidden pb-16 pt-28 sm:py-20"
    >
      <div className="relative mx-auto max-w-4xl px-6 sm:px-10">
        <AnimatedSection>
          <p className="text-xs uppercase tracking-[0.35em] text-[var(--accent)]">
            Kontak
          </p>
        </AnimatedSection>

        <AnimatedSection delay={0.1} className="mt-6">
          <h2 className="font-[family-name:var(--font-display)] text-[2.25rem] font-semibold leading-[1.1] tracking-tight text-[var(--foreground)] sm:text-5xl">
            Punya proyek atau ide?{" "}
            <span className="text-[var(--accent)]">Mari bicara.</span>
          </h2>
        </AnimatedSection>

        <div className="mt-10 flex flex-col">
          {channels.map((channel, i) => {
            const Icon = channel.icon;
            return (
              <AnimatedSection key={channel.label} delay={0.15 + i * 0.08}>
                <a
                  href={channel.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between gap-4 border-t border-[var(--border)] py-5 transition-colors last:border-b hover:bg-black/[0.02] active:bg-black/[0.03] sm:py-6"
                >
                  <span className="flex min-w-0 items-center gap-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--accent)]/[0.08] sm:h-auto sm:w-auto sm:bg-transparent">
                      <Icon
                        size={18}
                        className="text-[var(--accent)] transition-transform duration-300 group-hover:scale-110"
                      />
                    </span>
                    {/* phones: the handle sits under the label instead of squeezing beside it */}
                    <span className="flex min-w-0 flex-col">
                      <span className="font-[family-name:var(--font-display)] text-lg font-semibold leading-tight text-[var(--foreground)] sm:text-2xl">
                        {channel.label}
                      </span>
                      <span className="mt-0.5 truncate text-[13px] text-[var(--muted)] sm:hidden">
                        {channel.value}
                      </span>
                    </span>
                  </span>
                  <span className="hidden text-sm text-[var(--muted)] transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[var(--foreground)] sm:inline">
                    {channel.value}
                  </span>
                  <ArrowUpRight
                    size={18}
                    className="shrink-0 text-[var(--muted)] sm:hidden"
                  />
                </a>
              </AnimatedSection>
            );
          })}
        </div>

        <PageNav href="/" label="Kembali ke Beranda" />
      </div>
    </section>
  );
}
