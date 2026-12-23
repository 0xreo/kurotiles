import type { Metadata } from 'next';
import { getAllTemplateShowcases } from '@/lib/templates';
import { ExploreGalleryClient } from '@/components/ExploreGalleryClient';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Explore Templates',
  description:
    'Browse Kurotiles visual grid templates for developers, designers, founders, creators, and writers.',
};

export default function ExplorePage() {
  const showcases = getAllTemplateShowcases();
  return <ExploreGalleryClient showcases={showcases} />;
}
