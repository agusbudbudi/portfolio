import { track } from '../../../../lib/analytics';
import type { SimFeatureId } from '../../data/landingContent';

// PostHog events of the /qa-simulator landing, one helper per event so the
// names and props stay in one place (see "Product Analytics" in CLAUDE.md).
// The FAQ accordion already sends `faq_opened` (source landing_qa-simulator).

export type SimLandingPlacement = 'hero' | 'projects' | 'portfolio' | 'faq' | 'final';
export type SimLandingTarget = 'featured_project' | 'all_projects' | 'portfolio_qa' | 'mentoring' | 'whatsapp';
/** Where a task modal was opened from: the task bento or an interview question. */
export type SimTaskSource = 'tasks' | 'interview';

/** A landing CTA that is not a project card. */
export function trackSimLandingCta(placement: SimLandingPlacement, target: SimLandingTarget): void {
  track('simulator_landing_cta_clicked', { placement, target });
}

/** A project picked on the landing: its card, or its row inside a task modal. */
export function trackSimProjectClicked(props: {
  projectId: string;
  placement: 'project_card' | `task_modal_${SimTaskSource}`;
  difficulty?: string;
  position?: number;
  recommended?: boolean;
}): void {
  track('simulator_project_clicked', {
    project_id: props.projectId,
    placement: props.placement,
    difficulty: props.difficulty,
    position: props.position,
    recommended: props.recommended,
  });
}

export function trackSimTaskOpened(taskId: string, source: SimTaskSource): void {
  track('simulator_task_opened', { task_id: taskId, source });
}

export function trackSimFeatureOpened(featureId: SimFeatureId): void {
  track('simulator_feature_opened', { feature_id: featureId });
}

export function trackSimFeatureCtaClicked(featureId: SimFeatureId, to: string): void {
  track('simulator_feature_cta_clicked', { feature_id: featureId, target: to });
}
