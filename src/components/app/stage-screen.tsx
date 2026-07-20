import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Props = {
  title: string;
  stage: string;
  description: string;
};

export function StageScreen({ title, stage, description }: Props) {
  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-foreground/90 text-lg font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground text-xs">Roadmap: {stage}</p>
      </div>
      <Card className="max-w-2xl border-dashed">
        <CardHeader className="py-3">
          <CardTitle className="text-sm">Not wired yet in this build</CardTitle>
          <CardDescription className="text-xs leading-relaxed">{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <Link className="text-primary text-xs font-medium" href="/projects">
            Go to projects and plans
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
