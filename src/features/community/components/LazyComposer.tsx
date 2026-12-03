import React, { Suspense, lazy } from 'react';

// The rich text editor is only downloaded once someone opens the chat.
const Composer = lazy(() => import('./MessageComposer'));

const LazyComposer: React.FC<React.ComponentProps<typeof Composer>> = (props) => (
  <Suspense fallback={<div className={`shrink-0 ${props.edit ? 'h-[84px]' : 'h-[116px]'}`} />}>
    <Composer {...props} />
  </Suspense>
);

export default LazyComposer;
