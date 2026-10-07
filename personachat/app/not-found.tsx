import Link from 'next/link';

export default function NotFound() {
  return <main className="not-found"><span>404</span><h1>This page slipped from the manuscript.</h1><Link href="/">Return to FableChat</Link></main>;
}
