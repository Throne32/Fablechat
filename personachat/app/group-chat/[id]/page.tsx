'use client';

import { useParams } from 'next/navigation';
import { GroupChatPage } from '../../../App';

export default function GroupChat() {
  const id = useParams<{ id: string }>()?.id;
  if (!id) return null;
  return <GroupChatPage params={{ id }} />;
}
