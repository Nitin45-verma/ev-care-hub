import { Link } from "react-router-dom";
import { Button, Badge } from "../components/ui";

export function ComingSoonPage({ title, description }) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-border bg-surface p-8 text-center shadow-card space-y-4">
      <Badge variant="info">Next Step</Badge>
      <h1 className="text-2xl font-bold text-ink">{title}</h1>
      <p className="text-sm text-ink-muted">{description}</p>
      <div className="pt-2">
        <Link to="/">
          <Button variant="outline">Back to Home</Button>
        </Link>
      </div>
    </div>
  );
}
