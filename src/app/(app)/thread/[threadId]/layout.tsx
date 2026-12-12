import type { Metadata } from "next";
import { cache } from "react";

import { JsonLd, breadcrumbJsonLd, discussionJsonLd } from "@/components/seo/JsonLd";
import { copy } from "@/config/copy";
import { routes } from "@/config/site";
import { seoConfig } from "@/config/seo";
import { buildMetadata, snippet } from "@/lib/seo";
import { getThreadDetail } from "@/modules/threads/threads.service";

const getThread = cache(async (threadId: string) => {
  try {
    return await getThreadDetail(threadId);
  } catch {
    return null;
  }
});

type LayoutProps = { children: React.ReactNode; params: Promise<{ threadId: string }> };

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { threadId } = await params;
  const detail = await getThread(threadId);
  if (!detail) {
    return buildMetadata({ title: "Thread not found", path: routes.thread(threadId), index: false });
  }
  const { thread } = detail;
  let description = snippet(thread.body, 150);
  if (description.length < 70) {
    description = `${description} Join this thread and reply kindly when you are ready.`.slice(0, 160);
  }
  return buildMetadata({
    title: snippet(thread.title, 38),
    description,
    path: routes.thread(threadId),
    type: "article",
    index: true,
  });
}

export default async function ThreadDetailLayout({ children, params }: LayoutProps) {
  const { threadId } = await params;
  const detail = await getThread(threadId);
  return (
    <>
      <JsonLd
        id="thread-breadcrumb-jsonld"
        data={breadcrumbJsonLd(
          [
            { name: copy.nav.home, path: routes.home },
            { name: copy.threads.title, path: routes.threadList },
            { name: detail?.thread.title ?? copy.threads.title, path: routes.thread(threadId) },
          ],
          seoConfig.baseUrl,
        )}
      />
      {detail ? (
        <JsonLd
          id="thread-discussion-jsonld"
          data={discussionJsonLd({
            title: detail.thread.title,
            body: detail.thread.body,
            url: `${seoConfig.baseUrl}${routes.thread(threadId)}`,
            createdAt: detail.thread.createdAt,
          })}
        />
      ) : null}
      {children}
    </>
  );
}
