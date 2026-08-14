import { getAppContext } from "@/lib/app/get-app-context";
import { getOrCreateDefaultRates } from "@/lib/estimate/rates";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RatesForm } from "./ui/rates-form";

export default async function PricingPage() {
  const ctx = await getAppContext();
  if (!ctx) return null;
  const rates = await getOrCreateDefaultRates(ctx.orgId);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-foreground/90 text-lg font-semibold tracking-tight">Pricing</h1>
        <p className="text-muted-foreground text-xs">
          Field bid rates for paint and flooring. Used by the iPad app and web rough estimates.
        </p>
      </div>
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="text-sm">{rates.name}</CardTitle>
          <CardDescription className="text-xs">
            Change these to match your supplier and crew costs. Waste % is applied before pricing.
          </CardDescription>
        </CardHeader>
      </Card>
      <RatesForm
        initial={{
          flooringMaterialPerSf: rates.flooringMaterialPerSf,
          flooringLaborPerSf: rates.flooringLaborPerSf,
          flooringWastePct: rates.flooringWastePct,
          paintWallMaterialPerSf: rates.paintWallMaterialPerSf,
          paintWallLaborPerSf: rates.paintWallLaborPerSf,
          paintCeilingMaterialPerSf: rates.paintCeilingMaterialPerSf,
          paintCeilingLaborPerSf: rates.paintCeilingLaborPerSf,
          paintWastePct: rates.paintWastePct,
          flooringHoursPer100Sf: rates.flooringHoursPer100Sf,
          paintHoursPer100Sf: rates.paintHoursPer100Sf,
          laborHourlyBurden: rates.laborHourlyBurden,
        }}
      />
    </div>
  );
}
