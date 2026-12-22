'use client';

import dynamic from 'next/dynamic';

// The SDK talks to `window.aiwallet`, so the demo renders in the browser only. The rest of the page
// is static and stays useful without it.
const Demo = dynamic(() => import('./Demo'), { ssr: false, loading: () => <p>Loading the assistant…</p> });

export function DemoLoader() {
  return <Demo />;
}
