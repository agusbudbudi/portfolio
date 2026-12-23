import type React from 'react';
import {
  GlassApiIcon,
  GlassBugIcon,
  GlassChartIcon,
  GlassChecklistIcon,
  GlassDesignReviewIcon,
  GlassDocIcon,
  GlassRegressionIcon,
  GlassReleaseIcon,
  GlassTestPlanIcon,
  GlassVoucherIcon,
  type GlassIconProps,
} from '../../../../components/illustration/GlassProgramIcons';
import { SIM_TASK_CONTENT, type SimTaskContent } from '../../data/landingContent';

// Every kind of task across the simulator projects, for the "Tugas di
// simulator" bento (SimTasksSection + SimTaskModal) and "Siap interview".
// The copy lives in data/landingContent.ts (shared with the crawler HTML);
// this file only adds each task's icon.

export { SIM_PRODUCT, type SimProjectKey } from '../../data/landingContent';

export interface SimTask extends SimTaskContent {
  Icon: React.FC<GlassIconProps>;
}

const TASK_ICONS: Record<string, React.FC<GlassIconProps>> = {
  requirement: GlassDocIcon,
  'test-case': GlassChecklistIcon,
  'test-plan': GlassTestPlanIcon,
  api: GlassApiIcon,
  bug: GlassBugIcon,
  regression: GlassRegressionIcon,
  'design-review': GlassDesignReviewIcon,
  voucher: GlassVoucherIcon,
  performance: GlassChartIcon,
  release: GlassReleaseIcon,
};

export const SIM_TASKS: SimTask[] = SIM_TASK_CONTENT.map((t) => ({ ...t, Icon: TASK_ICONS[t.id] ?? GlassChecklistIcon }));
