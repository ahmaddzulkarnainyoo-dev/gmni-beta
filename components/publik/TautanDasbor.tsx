"use client";

import Link from "next/link";
import { useLinkStatus } from "next/link";
import { Spinner } from "@/components/ui/Spinner";

function StatusNavigasi({ label }: { label: string }) {
  const { pending } = useLinkStatus();

  return (
    <>
      <span
        aria-hidden
        className="inline-flex h-4 w-4 shrink-0 items-center justify-center"
      >
        {pending && <Spinner className="h-3 w-3 motion-reduce:animate-none" />}
      </span>
      <span role="status" className="sr-only">
        {pending ? `Membuka ${label}...` : ""}
      </span>
    </>
  );
}

export function TautanDasbor({
  href,
  label,
  className,
}: {
  href: "/dasbor" | "/admin";
  label: string;
  className: string;
}) {
  return (
    <Link href={href} className={className}>
      <span>{label}</span>
      <StatusNavigasi label={label} />
    </Link>
  );
}
