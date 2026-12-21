import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Check, Mail } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import TabToggle from '../../../components/common/TabToggle';
import WhatsAppIcon from '../../../components/illustration/WhatsAppIcon';
import {
  PARTNERSHIP_GROUPS,
  PARTNERSHIP_OFFERS,
  type PartnershipGroup,
  type PartnershipOffer,
} from '../data/partnerships';
import { OFFER_ICON } from './offerIcons';
import { partnershipEmailUrl, partnershipWhatsAppUrl, trackPartnershipContact } from './contactActions';

// "Pilih jalur kerjasama" (same pattern as the /mentoring "Untuk siapa"
// section): one tab per audience; the audience's title centred under the tabs,
// then a sticky square image on the left and its offers on the right.
// Deep links: #<group id> or #<offer id> pick the tab and scroll to it
// (footer links), an offer is highlighted briefly.

type GroupId = PartnershipGroup['id'];

const groupForHash = (hash: string): { group: GroupId; offer: string | null } | null => {
  const id = decodeURIComponent(hash.replace(/^#/, ''));
  if (!id) return null;
  for (const g of PARTNERSHIP_GROUPS) {
    if (g.id === id) return { group: g.id, offer: null };
    if (g.offers.some((o) => o.id === id)) return { group: g.id, offer: id };
  }
  return null;
};

// Same card as the "Sesi 1:1" booking card on the Portfolio Review result
// page (ReviewResultView): a light blue gradient header with the glass icon
// in the top right corner, eyebrow and title; points and actions below a hairline.
const OfferRow: React.FC<{ offer: PartnershipOffer; eyebrow: string; highlighted: boolean }> = ({ offer, eyebrow, highlighted }) => {
  const Icon = OFFER_ICON[offer.icon];
  return (
    <article
      id={offer.id}
      aria-labelledby={`${offer.id}-title`}
      className={`scroll-mt-28 bg-white rounded-xl border overflow-hidden shadow-[0_4px_18px_rgba(30,27,75,0.035)] transition-[border-color,box-shadow] duration-500 ${
        highlighted ? 'border-ld-violet ring-4 ring-ld-lilac' : 'border-ld-frost/70'
      }`}
    >
      <div className="relative px-5 pt-5 pb-4 pr-20 bg-[linear-gradient(135deg,#f3f9ff_0%,#ffffff_70%)]">
        <Icon size={48} className="absolute top-4 right-4 opacity-90" />
        <p className="m-0 text-[11px] font-semibold uppercase tracking-wider text-[#1f6fbf]">{eyebrow}</p>
        <h3 id={`${offer.id}-title`} className="m-0 mt-1 text-lg font-semibold tracking-[-0.01em] text-ld-onyx">
          {offer.title}
        </h3>
        <p className="m-0 mt-1.5 text-sm leading-relaxed text-ld-graphite">{offer.summary}</p>
      </div>
      <div className="px-5 pb-5 pt-4 border-0 border-t border-solid border-ld-frost">
        <ul className="m-0 p-0 list-none flex flex-col gap-1.5">
          {offer.points.map((point) => (
            <li key={point} className="flex items-start gap-2 text-[13px] leading-snug text-ld-graphite">
              <Check size={15} aria-hidden="true" className="mt-px shrink-0 text-ld-violet" />
              {point}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          {offer.primaryLink ? (
            <>
              <Link
                to={offer.primaryLink.to}
                onClick={() => trackPartnershipContact('mentor_apply', 'path', offer)}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-semibold no-underline transition-colors"
              >
                {offer.primaryLink.label} <ArrowRight size={16} />
              </Link>
              <a
                href={partnershipWhatsAppUrl(offer)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackPartnershipContact('whatsapp', 'path', offer)}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-ld-frost bg-white text-ld-onyx hover:bg-ld-cloud text-sm font-medium no-underline transition-colors"
              >
                <WhatsAppIcon size={16} /> Tanya dulu
              </a>
            </>
          ) : (
            <>
              <a
                href={partnershipWhatsAppUrl(offer)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackPartnershipContact('whatsapp', 'path', offer)}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-semibold no-underline transition-colors"
              >
                <WhatsAppIcon size={16} /> Diskusi via WhatsApp
              </a>
              <a
                href={partnershipEmailUrl(offer)}
                onClick={() => trackPartnershipContact('email', 'path', offer)}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-ld-frost bg-white text-ld-onyx hover:bg-ld-cloud text-sm font-medium no-underline transition-colors"
              >
                <Mail size={16} /> Email
              </a>
            </>
          )}
        </div>
      </div>
    </article>
  );
};

/** One audience image. All three stay mounted and cross-fade on tab change,
 *  so switching never shows an empty frame while an image loads. */
const GroupArt: React.FC<{ group: PartnershipGroup; active: boolean }> = ({ group, active }) => (
  <img
    src={group.image}
    alt={group.imageAlt}
    aria-hidden={!active}
    width={900}
    height={900}
    decoding="async"
    className={`absolute transition-opacity duration-300 ease-out ${active ? 'opacity-100' : 'opacity-0'} ${
      group.imageKind === 'photo'
        ? 'inset-0 w-full h-full object-cover'
        : 'bottom-0 left-1/2 -translate-x-1/2 w-[96%] max-w-none h-auto'
    }`}
  />
);

const PartnershipPathsSection: React.FC = () => {
  const { hash } = useLocation();
  const [active, setActive] = useState<GroupId>(() => groupForHash(hash)?.group ?? PARTNERSHIP_GROUPS[0].id);
  const [highlight, setHighlight] = useState<string | null>(null);

  // A new hash (footer link, also while on this page) picks the tab during
  // render; the effect below scrolls once the panel shows it.
  const [lastHash, setLastHash] = useState(hash);
  if (hash !== lastHash) {
    setLastHash(hash);
    const target = groupForHash(hash);
    if (target) setActive(target.group);
  }

  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const target = groupForHash(hash);
    if (!target) return;
    const scroll = window.setTimeout(() => {
      const el = (target.offer && document.getElementById(target.offer)) || sectionRef.current;
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setHighlight(target.offer);
    }, 120);
    const clear = window.setTimeout(() => setHighlight(null), 2400);
    return () => { window.clearTimeout(scroll); window.clearTimeout(clear); };
  }, [hash]);

  const group = PARTNERSHIP_GROUPS.find((g) => g.id === active) ?? PARTNERSHIP_GROUPS[0];

  return (
    <section ref={sectionRef} id="jalur" className="scroll-mt-16 py-12 md:py-24 bg-white font-ld-sans">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Section header: eyebrow, title, one supporting line, then the tabs. */}
        <div className="text-center">
          <p className="m-0 mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-ld-violet">Jalur kerjasama</p>
          <h2 className="m-0 font-semibold text-3xl sm:text-4xl tracking-[-0.02em] text-ld-graphite">
            Pilih Jalur Kerjasamamu
          </h2>
          <p className="m-0 mt-3 text-ld-slate max-w-2xl mx-auto text-base leading-relaxed text-balance">
            Tiga jalur, {PARTNERSHIP_OFFERS.length} bentuk kerjasama. Mulai dari yang paling dekat dengan posisimu.
          </p>
          <div className="mt-7 flex sm:justify-center max-w-full overflow-x-auto scrollbar-none">
            <TabToggle
              label="Pilih jalur kerjasama"
              value={active}
              onChange={setActive}
              options={PARTNERSHIP_GROUPS.map((g) => ({ value: g.id, label: g.label, count: g.offers.length }))}
            />
          </div>
        </div>

        <div role="tabpanel" aria-label={group.label}>
        {/* Tab intro: headline + one line, left-aligned above the image and offers. */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={group.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="mt-10 sm:mt-14 mb-6 sm:mb-8 max-w-2xl"
          >
            <h3 className="m-0 font-semibold text-xl sm:text-2xl leading-[1.25] tracking-[-0.02em] text-ld-onyx">
              {group.headline}
            </h3>
            <p className="m-0 mt-2 text-ld-slate text-[15px] leading-relaxed text-pretty">{group.description}</p>
          </motion.div>
        </AnimatePresence>

        {/* Left: square art card, sticky while the offers on the right scroll
            (same idea as the FAQ section). Right: plain column, no outer box,
            since an overflow-hidden wrapper would break sticky. */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6 lg:gap-12 items-start">
          <div className="lg:sticky lg:top-24">
            <div
              aria-hidden="true"
              className="relative aspect-square w-full max-w-[480px] mx-auto lg:max-w-none overflow-hidden rounded-3xl border border-ld-frost bg-ld-canvas"
            >
              {PARTNERSHIP_GROUPS.map((g) => (
                <GroupArt key={g.id} group={g} active={g.id === group.id} />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {group.offers.map((offer) => (
              <OfferRow key={offer.id} offer={offer} eyebrow={group.label} highlighted={highlight === offer.id} />
            ))}
          </div>
        </div>
        </div>
      </div>
    </section>
  );
};

export default PartnershipPathsSection;
