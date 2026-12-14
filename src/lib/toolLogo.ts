import type { ToolConfig } from '../types/portfolio';

/** Shown for a tool with no logo (e.g. one a member added by name): a generic brand-style tool icon. */
export const TOOL_FALLBACK_LOGO = '/shared/img/tools/tool-fallback.svg';

export const toolLogo = (tool: Pick<ToolConfig, 'logo'>): string => tool.logo?.trim() || TOOL_FALLBACK_LOGO;
