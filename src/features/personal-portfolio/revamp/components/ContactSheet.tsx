import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, X } from 'lucide-react';
import LinkedInLogo from '../../../../components/common/LinkedInLogo';
import WhatsAppIcon from '../../../../components/illustration/WhatsAppIcon';
import { useFocusTrap } from '../../../../hooks/useFocusTrap';
import { useSheetMotion } from '../../../../hooks/useSheetMotion';
import { adminWhatsAppUrl } from '../../../../lib/contact';
import { EMAIL, LINKEDIN_URL } from '../data';

// Gmail's official "M" in its four colours (the address is a Gmail one).
const GmailLogo: React.FC = () => (
  <svg viewBox="0 0 256 193" width="24" height="18" aria-hidden="true">
    <path fill="#4285F4" d="M58.182 192.05V93.14L27.507 65.077 0 49.504v125.091c0 9.658 7.825 17.455 17.455 17.455h40.727Z" />
    <path fill="#34A853" d="M197.818 192.05h40.727c9.659 0 17.455-7.826 17.455-17.455V49.505l-31.156 17.837-27.026 25.798v98.91Z" />
    <path fill="#EA4335" d="m58.182 93.14-4.174-38.647 4.174-36.989L128 69.868l69.818-52.364 4.669 34.992-4.669 40.644L128 145.504z" />
    <path fill="#FBBC04" d="M197.818 17.504V93.14L256 49.504V26.231c0-21.585-24.64-33.89-41.89-20.945l-16.292 12.218Z" />
    <path fill="#C5221F" d="M0 49.504l26.759 20.07L58.182 93.14V17.504L41.89 5.286C24.61-7.66 0 4.646 0 26.23v23.273Z" />
  </svg>
);

// Brand logos in their own colours, each on a glass tile.
const OPTIONS: { logo: React.ReactNode; label: string; detail: string; href: string; external: boolean }[] = [
  {
    logo: (
      <span className="text-[#25D366] grid">
        <WhatsAppIcon size={26} />
      </span>
    ),
    label: 'WhatsApp',
    detail: 'Chat with me directly',
    // My number (the Mentor.QA admin contact in lib/contact.ts), with a first line filled in.
    href: adminWhatsAppUrl("Hi Agus, I found your portfolio and I'd like to chat."),
    external: true,
  },
  { logo: <GmailLogo />, label: 'Email', detail: EMAIL, href: `mailto:${EMAIL}`, external: false },
  { logo: <LinkedInLogo size={24} />, label: 'LinkedIn', detail: 'linkedin.com/in/agus-budiman', href: LINKEDIN_URL, external: true },
];

/**
 * Contact options opened from the header's Contact button: a centred dialog,
 * a bottom sheet below 640px (useSheetMotion, same feel as the app's dialogs).
 * Esc, the backdrop and the close button close it; focus stays inside while open
 * and the page behind does not scroll. Rendered by RevampLayout, inside .pp-dark,
 * outside the header (the header's transform would trap a fixed child).
 */
const ContactSheet: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { close, sheet, overlay, panel } = useSheetMotion(onClose);
  const trapRef = useFocusTrap<HTMLDivElement>();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [close]);

  return (
    <div className={`fixed inset-0 z-50 flex ${sheet ? 'items-end' : 'items-center justify-center p-4'}`}>
      <motion.div {...overlay} className="absolute inset-0 bg-black/70" onClick={close} aria-hidden="true" />
      <motion.div
        {...panel}
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pp-contact-title"
        className={`relative w-full outline-none bg-[#0c0c12] border border-white/10 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] overflow-hidden ${
          sheet ? 'rounded-t-3xl pb-[max(1.5rem,env(safe-area-inset-bottom))]' : 'max-w-[440px] rounded-3xl'
        }`}
      >
        {/* Same soft violet glow as the page surfaces, behind the header of the sheet. */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-40 pointer-events-none"
          style={{ background: 'radial-gradient(70% 100% at 50% 0%, rgba(124,109,255,0.28), rgba(124,109,255,0) 70%)' }}
        />
        {sheet && <div aria-hidden="true" className="relative mx-auto mt-3 h-1.5 w-10 rounded-full bg-white/20" />}
        <div className="relative p-6 sm:p-7 flex flex-col gap-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <h2 id="pp-contact-title" className="m-0 text-[26px] leading-tight font-semibold text-white">
                Let's <span className="pp-gradient-text">talk</span>
              </h2>
              <p className="m-0 text-[14px] text-ld-slate">Pick whatever is easiest for you.</p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="w-9 h-9 flex-shrink-0 grid place-items-center rounded-full border border-white/10 bg-transparent text-white/70 hover:text-white cursor-pointer"
            >
              <X size={17} />
            </button>
          </div>
          <ul className="m-0 p-0 list-none flex flex-col gap-2.5">
            {OPTIONS.map((o) => (
              <li key={o.label}>
                <a
                  href={o.href}
                  target={o.external ? '_blank' : undefined}
                  rel={o.external ? 'noopener noreferrer' : undefined}
                  onClick={() => close()}
                  className="pp-card group flex items-center gap-4 p-3.5 no-underline"
                >
                  <span className="pp-glass w-12 h-12 flex-shrink-0 rounded-[14px] grid place-items-center">
                    {o.logo}
                  </span>
                  <span className="flex flex-col gap-0.5 min-w-0 flex-grow">
                    <span className="text-[16px] font-semibold text-white">{o.label}</span>
                    <span className="text-[13px] text-ld-slate truncate">{o.detail}</span>
                  </span>
                  <ArrowUpRight size={18} className="flex-shrink-0 text-white/40 transition-colors group-hover:text-white" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
    </div>
  );
};

export default ContactSheet;
