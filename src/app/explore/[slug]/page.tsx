import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTemplateShowcaseBySlug } from '@/lib/templates';
import { ExplorePreviewClient } from '@/components/ExplorePreviewClient';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const showcase = getTemplateShowcaseBySlug(slug);
  if (!showcase) {
    return {
      title: 'Template not found',
    };
  }
  return {
    title: `${showcase.name} Template`,
    description: showcase.description,
  };
}

export default async function ExploreTemplatePreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const showcase = getTemplateShowcaseBySlug(slug);
  if (!showcase) {
    notFound();
  }
  return <ExplorePreviewClient showcase={showcase} />;
}
