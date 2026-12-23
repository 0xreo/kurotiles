import type { Metadata } from 'next';
import { getAllTemplateShowcases } from '@/lib/templates';
import { ExploreGalleryClient } from '@/components/ExploreGalleryClient';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Templates',
  description:
    'Start with a curated Kurotiles layout template for engineers, designers, founders, creators, and writers.',
};

export default function TemplatesPage() {
  const showcases = getAllTemplateShowcases();
  return <ExploreGalleryClient showcases={showcases} />;
}
