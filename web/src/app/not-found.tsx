import Link from "next/link";
export default function NotFound() {
  return (
    <div className="page py-32">
      <h1 className="text-5xl">This page doesn’t exist</h1>
      <p className="mt-4 text-ink-soft">Check the address, or go back to the <Link className="link" href="/">home page</Link>.</p>
    </div>
  );
}
