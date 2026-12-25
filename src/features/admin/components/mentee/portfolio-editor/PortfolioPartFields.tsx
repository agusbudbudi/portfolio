import React from 'react';
import { Github, Globe, Linkedin, Mail, Phone } from 'lucide-react';
import type { PortfolioData, SkillConfig, ToolConfig } from '../../../../../types/portfolio';
import type { PortfolioPart } from '../../../../../lib/portfolioSections';
import { partHasError } from '../../../../../lib/portfolioSections';
import ImageUploadField from '../../superadmin/ImageUploadField';
import CvUploadField from '../CvUploadField';
import AvailabilityField from '../AvailabilityField';
import ExperienceListEditor from '../ExperienceListEditor';
import EducationListEditor from '../EducationListEditor';
import ProjectListEditor from '../ProjectListEditor';
import PortfolioSkillsField from '../PortfolioSkillsField';
import QaDeliverablesEditor from '../QaDeliverablesEditor';
import QaSimulatorPortfolioField from '../QaSimulatorPortfolioField';
import GithubRepoListEditor from '../GithubRepoListEditor';
import SectionOrderEditor from '../SectionOrderEditor';
import EndorsementListEditor from '../EndorsementListEditor';
import CertificationListEditor from '../CertificationListEditor';
import ArticleListEditor from '../ArticleListEditor';
import FormField from '../../shared/FormField';
import Checkbox from '../../../../../components/common/Checkbox';
import { AffixInput, LIST_INPUT_CLASS, TextHint } from '../listEditorKit';

// The fields of one portfolio form part. Shared by the admin accordion form
// (PortfolioForm, one AccordionSection per part) and the member editor
// (PortfolioEditor, a few parts per section page), so both edit the same way.

export const PORTFOLIO_INPUT_CLASS = LIST_INPUT_CLASS;

export interface PortfolioPartFieldsProps {
  part: PortfolioPart;
  data: PortfolioData;
  onChange: (data: PortfolioData) => void;
  /** Show field errors (after a save attempt). */
  submitted: boolean;
  tools: ToolConfig[];
  skills: SkillConfig[];
  /** QA Simulator picker: whose finished projects to list (null = the signed-in user). */
  ownerId: string | null;
  /** Profile only: the slug field. */
  slug?: string;
  onSlugChange?: (slug: string) => void;
  slugHint?: React.ReactNode;
}

const inputClass = PORTFOLIO_INPUT_CLASS;

const PortfolioPartFields: React.FC<PortfolioPartFieldsProps> = ({
  part, data, onChange: setData, submitted, tools, skills, ownerId, slug = '', onSlugChange, slugHint,
}) => {
  switch (part) {
    case 'profile':
      return (
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-x-6 gap-y-4">
            <ImageUploadField
              label="Foto profil"
              value={data.profile.photo}
              onChange={(photo) => setData({ ...data, profile: { ...data.profile, photo } })}
              feature="portfolio"
              maxWidth={480}
              ratioHint="Rasio 1:1, mis. 480×480px"
              shape="rounded-md"
              fallbackSrc="/saas-portfolio/img/portfolio-public/default-avatar-portfolio.webp"
            />
            <div className="flex flex-col gap-4 min-w-0">
              <FormField label="Nama lengkap" required error={submitted && !data.profile.name.trim() ? 'Nama wajib diisi.' : null}>
                <input
                  type="text"
                  value={data.profile.name}
                  onChange={(e) => setData({ ...data, profile: { ...data.profile, name: e.target.value } })}
                  autoComplete="name"
                  className={inputClass}
                />
              </FormField>
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_150px] gap-4">
                <FormField label="Headline" optional hint={<span className="block mt-1.5 text-[11px] text-ld-fog">Tampil di bawah nama kamu.</span>}>
                  <input
                    type="text"
                    value={data.profile.role ?? ''}
                    onChange={(e) => setData({ ...data, profile: { ...data.profile, role: e.target.value } })}
                    placeholder="QA Engineer | Manual & API Testing"
                    className={inputClass}
                  />
                </FormField>
                <FormField label="Pengalaman" optional>
                  <AffixInput
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={data.profile.yearsOfExperience ?? ''}
                    onChange={(e) => setData({
                      ...data,
                      profile: { ...data.profile, yearsOfExperience: e.target.value === '' ? undefined : Number(e.target.value) },
                    })}
                    placeholder="0"
                    aria-label="Lama pengalaman dalam tahun"
                  />
                  <span className="block mt-1.5 text-[11px] text-ld-fog">dalam tahun</span>
                </FormField>
              </div>
            </div>
          </div>

          <FormField label="Bio" required error={submitted && !data.profile.bio.trim() ? 'Bio wajib diisi.' : null}>
            <textarea
              value={data.profile.bio}
              onChange={(e) => setData({ ...data, profile: { ...data.profile, bio: e.target.value } })}
              rows={4}
              placeholder="Mis. QA Engineer dengan 2 tahun pengalaman di fintech. Fokus di manual dan API testing, sedang belajar automation dengan Playwright."
              className={inputClass}
            />
            <TextHint tip="Siapa kamu, fokus QA kamu, dan apa yang sedang kamu cari." length={data.profile.bio.length} recommended={350} />
          </FormField>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <FormField
              label="Link portfolio"
              required
              hint={<span className="block text-[11px] mt-1.5">{slugHint ?? <span className="text-ld-fog">Huruf kecil, angka, dan tanda hubung.</span>}</span>}
              error={submitted && !slug.trim() ? 'Link portfolio wajib diisi.' : null}
            >
              <AffixInput
                prefix={`${typeof window === 'undefined' ? '' : window.location.host}/portfolio/`}
                value={slug}
                onChange={(e) => onSlugChange?.(e.target.value)}
                placeholder="nama-kamu"
                aria-label="Link portfolio"
              />
            </FormField>
            <CvUploadField
              label="CV (PDF)"
              value={data.profile.cvUrl}
              onChange={(cvUrl) => setData({ ...data, profile: { ...data.profile, cvUrl } })}
              hint="CV yang sama tampil di halaman Profil akunmu."
            />
          </div>
        </div>
      );

    case 'availability':
      return <AvailabilityField value={data.availability} onChange={(availability) => setData({ ...data, availability })} />;

    case 'experience':
      return <ExperienceListEditor experience={data.experience} onChange={(experience) => setData({ ...data, experience })} submitted={submitted} />;

    case 'education':
      return <EducationListEditor education={data.education} onChange={(education) => setData({ ...data, education })} submitted={submitted} />;

    case 'projects':
      return <ProjectListEditor projects={data.projects} tools={tools} onChange={(projects) => setData({ ...data, projects })} submitted={submitted} />;

    case 'qaDeliverables':
      return <QaDeliverablesEditor value={data.qaDeliverables} onChange={(qaDeliverables) => setData({ ...data, qaDeliverables })} submitted={submitted} />;

    case 'qaSimulator':
      return (
        <QaSimulatorPortfolioField
          value={data.qaSimulator ?? { projectIds: [] }}
          onChange={(qaSimulator) => setData({ ...data, qaSimulator })}
          ownerId={ownerId}
        />
      );

    case 'skills':
      return <PortfolioSkillsField allSkills={skills} entries={data.skillEntries} onChange={(skillEntries) => setData({ ...data, skillEntries })} />;

    case 'endorsements':
      return <EndorsementListEditor endorsements={data.endorsements} onChange={(endorsements) => setData({ ...data, endorsements })} submitted={submitted} />;

    case 'certifications':
      return <CertificationListEditor certifications={data.certifications} onChange={(certifications) => setData({ ...data, certifications })} submitted={submitted} />;

    case 'articles':
      return <ArticleListEditor articles={data.articles} onChange={(articles) => setData({ ...data, articles })} submitted={submitted} />;

    case 'socials': {
      const social = (key: keyof PortfolioData['socials'], value: string) => setData({ ...data, socials: { ...data.socials, [key]: value } });
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-4">
          <FormField
            label="LinkedIn"
            required={data.cta.showConnectLinkedin}
            optional={!data.cta.showConnectLinkedin}
            error={submitted && partHasError('socials', data) ? 'LinkedIn wajib diisi karena tombol "Connect LinkedIn" aktif.' : null}
          >
            <AffixInput icon={<Linkedin size={16} />} type="url" value={data.socials.linkedin ?? ''} onChange={(e) => social('linkedin', e.target.value)} placeholder="https://linkedin.com/in/…" />
          </FormField>
          <FormField label="GitHub" optional>
            <AffixInput icon={<Github size={16} />} type="url" value={data.socials.github ?? ''} onChange={(e) => social('github', e.target.value)} placeholder="https://github.com/…" />
          </FormField>
          <FormField label="WhatsApp" optional hint={<span className="block mt-1.5 text-[11px] text-ld-fog">Diawali kode negara, tanpa tanda +, mis. 6281234567890.</span>}>
            <AffixInput icon={<Phone size={16} />} type="text" inputMode="numeric" value={data.socials.whatsapp ?? ''} onChange={(e) => social('whatsapp', e.target.value.replace(/\D/g, ''))} placeholder="6281234567890" />
          </FormField>
          <FormField label="Email" optional>
            <AffixInput icon={<Mail size={16} />} type="email" value={data.socials.email ?? ''} onChange={(e) => social('email', e.target.value)} placeholder="nama@email.com" />
          </FormField>
          <FormField label="Website lain" optional className="md:col-span-2">
            <AffixInput icon={<Globe size={16} />} type="url" value={data.socials.portfolioUrl ?? ''} onChange={(e) => social('portfolioUrl', e.target.value)} placeholder="https://… (blog, Notion, atau portfolio lain)" />
          </FormField>
        </div>
      );
    }

    case 'githubActivity':
      return (
        <div className="flex flex-col gap-4">
          <Checkbox checked={data.githubActivity.showActivity} onChange={(c) => setData({ ...data, githubActivity: { ...data.githubActivity, showActivity: c } })} size="sm" align="center" className="select-none" labelClassName="text-sm leading-relaxed text-ld-graphite">Tampilkan grafik kontribusi dan aktivitas GitHub terbaru</Checkbox>
          {data.githubActivity.showActivity && (
            <FormField
              label="Username GitHub"
              required
              className="md:max-w-sm"
              error={submitted && partHasError('githubActivity', data) ? 'Isi username GitHub yang valid.' : null}
            >
              <AffixInput
                prefix="github.com/"
                value={data.githubActivity.username}
                onChange={(e) => setData({ ...data, githubActivity: { ...data.githubActivity, username: e.target.value.trim() } })}
                placeholder="username"
                aria-label="Username GitHub"
              />
            </FormField>
          )}
        </div>
      );

    case 'githubRepos':
      return <GithubRepoListEditor repos={data.githubRepos} onChange={(githubRepos) => setData({ ...data, githubRepos })} submitted={submitted} />;

    case 'cta': {
      const ctaActive = data.cta.showViewCv || data.cta.showConnectLinkedin;
      return (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2.5">
            <span className="text-xs font-medium text-ld-graphite">Tombol yang ditampilkan</span>
            <Checkbox checked={data.cta.showViewCv} onChange={(c) => setData({ ...data, cta: { ...data.cta, showViewCv: c } })} size="sm" align="center" className="select-none" labelClassName="text-sm leading-relaxed text-ld-graphite">Lihat CV {!data.profile.cvUrl && <span className="text-xs text-ld-fog">(upload CV dulu di bagian Profil)</span>}</Checkbox>
            <Checkbox checked={data.cta.showConnectLinkedin} onChange={(c) => setData({ ...data, cta: { ...data.cta, showConnectLinkedin: c } })} size="sm" align="center" className="select-none" labelClassName="text-sm leading-relaxed text-ld-graphite">Connect LinkedIn</Checkbox>
          </div>
          <FormField label="Judul" required={ctaActive} optional={!ctaActive} error={submitted && ctaActive && !data.cta.title.trim() ? 'Judul ajakan wajib diisi.' : null}>
            <input
              type="text"
              value={data.cta.title}
              onChange={(e) => setData({ ...data, cta: { ...data.cta, title: e.target.value } })}
              placeholder="Tertarik bekerja sama?"
              className={inputClass}
            />
          </FormField>
          <FormField
            label="Deskripsi"
            required={ctaActive}
            optional={!ctaActive}
            hint={<span className="block mt-1.5 text-[11px] text-ld-fog">Bagian ajakan tampil di akhir portfolio selama judul atau deskripsinya terisi. Kosongkan keduanya untuk menyembunyikannya.</span>}
            error={submitted && ctaActive && !data.cta.description.trim() ? 'Deskripsi ajakan wajib diisi.' : null}
          >
            <textarea
              value={data.cta.description}
              onChange={(e) => setData({ ...data, cta: { ...data.cta, description: e.target.value } })}
              rows={3}
              placeholder="Saya terbuka untuk posisi QA Engineer. Hubungi saya lewat LinkedIn atau unduh CV saya."
              className={inputClass}
            />
          </FormField>
        </div>
      );
    }

    case 'order':
      return <SectionOrderEditor order={data.sectionOrder} onChange={(sectionOrder) => setData({ ...data, sectionOrder })} />;
  }
};

export default PortfolioPartFields;
