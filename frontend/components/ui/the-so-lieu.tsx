import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type Props = { nhan: string; giaTri: number; moTa?: string; moTaClassName?: string; isLoading?: boolean };

export function TheSoLieu({ nhan, giaTri, moTa, moTaClassName, isLoading }: Props) {
  return (
    <Card className="px-4 py-3">
      <p className="text-sm text-muted-foreground">{nhan}</p>
      {isLoading ? <Skeleton className="mt-1 h-9 w-12" /> : <p className="mt-1 text-3xl font-semibold tabular-nums">{giaTri}</p>}
      {moTa && <p className={cn("mt-0.5 text-xs text-muted-foreground", moTaClassName)}>{moTa}</p>}
    </Card>
  );
}
