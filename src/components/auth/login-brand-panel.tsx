import { Logo } from "@/components/logo";

const stats = [
  { value: "312", label: "registrations checked" },
  { value: "5", label: "flagged for review" },
  { value: "~4 hrs", label: "of manual checking saved" },
];

export function LoginBrandPanel() {
  return (
    <aside className="login-brand-panel">
      <div className="login-brand"><Logo /></div>
      <div className="login-brand-main">
        <div className="login-brand-copy">
          <h1>300 screenshots in.<br /><span>5 need your eyes.</span></h1>
          <p>PayProof reads every UPI payment screenshot, flags the duplicates and edits, and gives your club a clean approved list.</p>
        </div>
      </div>
      <div className="login-stats" aria-label="PayProof impact">
        {stats.map((stat) => (
          <div className="login-stat" key={stat.label}>
            <strong>{stat.value}</strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </div>
    </aside>
  );
}
