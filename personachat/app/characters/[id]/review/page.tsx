'use client';

import { useParams } from 'next/navigation';
import { CharacterReviewPage } from '../../../../components/StitchPages';

export default function CharacterReview() {
  const id = useParams<{ id: string }>()?.id;
  if (!id) return null;
  return <CharacterReviewPage params={{ id }} />;
}
