import type { Content, ProjectDetail } from '@room/shared';
import { renderToString } from 'react-dom/server';
import { Lite } from './lite/Lite.tsx';
export { pageMeta, publicPaths } from './lib/seo.ts';
export { contentSchema, projectDetailSchema, fallbackContent } from '@room/shared';
export const render = (path: string, content: Content, detail: ProjectDetail | null) => renderToString(<Lite path={path} content={content} detail={detail} />);
