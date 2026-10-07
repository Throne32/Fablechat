'use client';

import { useParams } from 'next/navigation';
import { CharacterForgePage } from '../../../../components/StitchPages';

export default function EditCharacter() {
  const id = useParams<{ id: string }>()?.id;
  if (!id) return null;
  return <CharacterForgePage roleId={id} />;
}
