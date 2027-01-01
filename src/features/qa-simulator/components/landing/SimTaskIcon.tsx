import React from 'react';
import type { SimTask } from './simTasks';

const HOVER_EASE = 'duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

// A simulator task's duotone glass icon as a tile's focal point (52px, 56 for
// wide tiles); grows a little when the parent `group` is hovered.
const SimTaskIcon: React.FC<{ task: SimTask; wide?: boolean }> = ({ task, wide }) => (
  <task.Icon size={wide ? 56 : 52} className={`shrink-0 transition-[scale] ${HOVER_EASE} group-hover:scale-110 motion-reduce:transition-none`} />
);

export default SimTaskIcon;
