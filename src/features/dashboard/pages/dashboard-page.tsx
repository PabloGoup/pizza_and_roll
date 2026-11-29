import { endOfDay, endOfMonth, format, startOfDay, startOfMonth, subDays, subMonths } from "date-fns";
import { Activity, BanknoteArrowDown, Receipt, ShoppingCart, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Link } from "react-router-dom";

import { LoadingState } from "@/components/common/loading-state";
import { MetricCard } from "@/components/common/metric-card";
import { PageHeader } from "@/components/common/page-header";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useDashboardMetrics } from "@/features/dashboard/hooks/use-dashboard";
import { formatCurrency } from "@/lib/format";
import type { DashboardRange } from "@/types/domain";

const pieColors = ["#f97316", "#fb923c", "#facc15", "#38bdf8"];

type RangeKey = "hoy" | "ayer" | "7dias" | "mes" | "mesAnterior" | "otroMes" | "fecha" | "rango";

const RANGE_PRESETS: Array<{ key: RangeKey; label: string }> = [
  { key: "hoy", label: "Hoy" },
  { key: "ayer", label: "Ayer" },
  { key: "7dias", label: "7 días" },
  { key: "mes", label: "Este mes" },
  { key: "mesAnterior", label: "Mes anterior" },
  { key: "otroMes", label: "Elegir mes" },
  { key: "fecha", label: "Elegir día" },
  { key: "rango", label: "Rango de fechas" },
];

// Convierte "AAAA-MM-DD" o "AAAA-MM" en fecha local (sin desfase UTC).
function parseLocalDate(value: string) {
  const [year, month, day = 1] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toInputDate(date: Date) {
  return format(date, "yyyy-MM-dd");
}

interface CustomSelection {
  month: string;
  day: string;
  rangeFrom: string;
  rangeTo: string;
}

function buildRange(key: RangeKey, custom: CustomSelection): DashboardRange | undefined | null {
  const now = new Date();

  switch (key) {
    case "hoy":
      return undefined;
    case "ayer": {
      const yesterday = subDays(now, 1);
      return { from: startOfDay(yesterday).toISOString(), to: endOfDay(yesterday).toISOString() };
    }
    case "7dias":
      return { from: startOfDay(subDays(now, 6)).toISOString(), to: endOfDay(now).toISOString() };
    case "mes":
      return { from: startOfMonth(now).toISOString(), to: endOfDay(now).toISOString() };
    case "mesAnterior": {
      const previous = subMonths(now, 1);
      return { from: startOfMonth(previous).toISOString(), to: endOfMonth(previous).toISOString() };
    }
    case "otroMes": {
      if (!custom.month) return null;
      const month = parseLocalDate(custom.month);
      return { from: startOfMonth(month).toISOString(), to: endOfMonth(month).toISOString() };
    }
    case "fecha": {
      if (!custom.day) return null;
      const day = parseLocalDate(custom.day);
      return { from: startOfDay(day).toISOString(), to: endOfDay(day).toISOString() };
    }
    case "rango": {
      if (!custom.rangeFrom || !custom.rangeTo) return null;
      const fromDate = parseLocalDate(custom.rangeFrom);
      const toDate = parseLocalDate(custom.rangeTo);
      const [start, end] = fromDate <= toDate ? [fromDate, toDate] : [toDate, fromDate];
      return { from: startOfDay(start).toISOString(), to: endOfDay(end).toISOString() };
    }
  }
}

export function DashboardPage() {
  const today = new Date();
  const [rangeKey, setRangeKey] = useState<RangeKey>("hoy");
  const [custom, setCustom] = useState<CustomSelection>({
    month: format(subMonths(today, 1), "yyyy-MM"),
    day: toInputDate(today),
    rangeFrom: toInputDate(startOfMonth(today)),
    rangeTo: toInputDate(today),
  });
  const builtRange = useMemo(() => buildRange(rangeKey, custom), [rangeKey, custom]);
  const range = builtRange ?? undefined;
  const isToday = rangeKey === "hoy";
  const metrics = useDashboardMetrics(range, builtRange !== null);
  const updateCustom = (patch: Partial<CustomSelection>) => setCustom((current) => ({ ...current, ...patch }));

  const filters = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {RANGE_PRESETS.map((preset) => (
          <Button
            key={preset.key}
            variant={rangeKey === preset.key ? "default" : "outline"}
            size="sm"
            className="rounded-full"
            onClick={() => setRangeKey(preset.key)}
          >
            {preset.label}
          </Button>
        ))}
      </div>

      {rangeKey === "otroMes" ? (
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="dashboard-month">Mes</Label>
            <Input
              id="dashboard-month"
              type="month"
              className="w-44"
              value={custom.month}
              max={format(today, "yyyy-MM")}
              onChange={(event) => updateCustom({ month: event.target.value })}
            />
          </div>
        </div>
      ) : null}

      {rangeKey === "fecha" ? (
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="dashboard-day">Día</Label>
            <Input
              id="dashboard-day"
              type="date"
              className="w-44"
              value={custom.day}
              max={toInputDate(today)}
              onChange={(event) => updateCustom({ day: event.target.value })}
            />
          </div>
        </div>
      ) : null}

      {rangeKey === "rango" ? (
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="dashboard-from">Desde</Label>
            <Input
              id="dashboard-from"
              type="date"
              className="w-44"
              value={custom.rangeFrom}
              max={toInputDate(today)}
              onChange={(event) => updateCustom({ rangeFrom: event.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dashboard-to">Hasta</Label>
            <Input
              id="dashboard-to"
              type="date"
              className="w-44"
              value={custom.rangeTo}
              max={toInputDate(today)}
              onChange={(event) => updateCustom({ rangeTo: event.target.value })}
            />
          </div>
        </div>
      ) : null}

      {range && !isToday ? (
        <p className="text-sm text-muted-foreground">
          Mostrando del {format(new Date(range.from), "dd/MM/yyyy")} al {format(new Date(range.to), "dd/MM/yyyy")}
        </p>
      ) : null}
    </div>
  );

  if (builtRange === null) {
    return (
      <div className="space-y-6">
        {filters}
        <p className="text-sm text-muted-foreground">Selecciona las fechas para ver las ventas.</p>
      </div>
    );
  }

  if (metrics.isLoading) {
    return (
      <div className="space-y-6">
        {filters}
        <LoadingState label="Cargando dashboard operativo..." />
      </div>
    );
  }

  if (!metrics.data) {
    return (
      <div className="space-y-6">
        {filters}
        <LoadingState label="No fue posible cargar las métricas." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard operativo"
        description="Resumen diario de ventas, caja y comportamiento del local."
        action={
          <div className="flex gap-2">
            <Link to="/caja" className={buttonVariants({ variant: "outline", className: "rounded-full" })}>
              Ir a caja
            </Link>
            <Link to="/ventas" className={buttonVariants({ className: "rounded-full" })}>
              Nueva venta
            </Link>
          </div>
        }
      />

      {filters}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          label={isToday ? "Ventas del día" : "Ventas del período"}
          value={formatCurrency(metrics.data.totalSalesToday)}
          hint="Total neto sin anulaciones"
          icon={<ShoppingCart className="size-4" />}
        />
        <MetricCard
          label={isToday ? "Pedidos de hoy" : "Pedidos del período"}
          value={metrics.data.ordersToday.toString()}
          hint="Locales, retiros y despachos"
          icon={<Receipt className="size-4" />}
        />
        <MetricCard
          label="Ticket promedio"
          value={formatCurrency(metrics.data.averageTicket)}
          hint="Promedio por pedido"
          icon={<Activity className="size-4" />}
        />
        <MetricCard
          label="Caja esperada"
          value={formatCurrency(metrics.data.expectedCash)}
          hint="Ventas en efectivo + fondo neto de caja"
          icon={<BanknoteArrowDown className="size-4" />}
        />
        <MetricCard
          label="Anulaciones"
          value={metrics.data.cancelledOrders.toString()}
          hint={isToday ? "Ventas canceladas hoy" : "Ventas canceladas en el período"}
          icon={<XCircle className="size-4" />}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle>Ventas por hora</CardTitle>
            <CardDescription>Lectura rápida del ritmo operativo del turno.</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.data.salesByHour}>
                <XAxis dataKey="label" stroke="currentColor" opacity={0.35} />
                <YAxis stroke="currentColor" opacity={0.35} tickFormatter={(value) => `$${value / 1000}k`} />
                <Tooltip formatter={(value) => formatCurrency(Number(value ?? 0))} />
                <Bar dataKey="total" fill="#f97316" radius={[12, 12, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-border/70">
          <CardHeader>
            <CardTitle>Mix de pagos</CardTitle>
            <CardDescription>Distribución diaria por medio de pago.</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics.data.paymentMix}
                  innerRadius={70}
                  outerRadius={110}
                  paddingAngle={3}
                  dataKey="value"
                  nameKey="name"
                >
                  {metrics.data.paymentMix.map((entry, index) => (
                    <Cell key={entry.name} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(Number(value ?? 0))} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/70">
        <CardHeader>
          <CardTitle>Productos más vendidos</CardTitle>
          <CardDescription>Concentración de demanda para el turno actual.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {metrics.data.topProducts.map((product) => (
            <div key={product.name} className="rounded-2xl border border-border/70 bg-muted/20 p-4">
              <p className="font-medium">{product.name}</p>
              <p className="mt-2 text-sm text-muted-foreground">{product.quantity} unidades</p>
              <p className="mt-4 text-lg font-semibold">{formatCurrency(product.revenue)}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
