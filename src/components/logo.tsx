import { Check } from "lucide-react";
import Link from "next/link";

export function Logo() {
  return (
    <Link className="brand" href="/" aria-label="PayProof home">
      <span className="brand-mark" aria-hidden="true">
        <Check size={21} strokeWidth={3} />
      </span>
      <span>PayProof</span>
    </Link>
  );
}
