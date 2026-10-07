'use client';

import { useParams } from 'next/navigation';
import { ChatPage } from '../../../App';

export default function Chat() {
  const id = useParams<{ id: string }>()?.id;
  if (!id) return null;
  return <ChatPage params={{ id }} />;
}
