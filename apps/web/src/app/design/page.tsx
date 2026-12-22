"use client";

import { useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Table, Td, Th } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { ToastProvider, useToast } from "@/components/ui/Toast";
import { CHART_AXIS_COLOR, CHART_COLORS, CHART_GRID_COLOR } from "@/lib/chart-theme";
import { formatRate } from "@/lib/format";

const TREND = [
  { day: "Mon", gemini: 40, groq: 30 },
  { day: "Tue", gemini: 45, groq: 35 },
  { day: "Wed", gemini: 52, groq: 38 },
  { day: "Thu", gemini: 55, groq: 44 },
];

function Gallery(): React.JSX.Element {
  const [modalOpen, setModalOpen] = useState(false);
  const toast = useToast();

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Component gallery</h1>
        <ThemeToggle />
      </header>

      <section aria-labelledby="buttons" className="flex flex-col gap-3">
        <h2 id="buttons" className="font-medium">
          Buttons and badges
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button disabled>Disabled</Button>
          <Badge>Neutral</Badge>
          <Badge tone="success">Done</Badge>
          <Badge tone="warning">Queued</Badge>
          <Badge tone="danger">Failed</Badge>
        </div>
      </section>

      <section aria-labelledby="forms" className="flex flex-col gap-3">
        <h2 id="forms" className="font-medium">
          Form fields
        </h2>
        <Input label="Brand name" placeholder="Acme" />
        <Input label="Domain" defaultValue="not a domain" error="Enter a valid domain" />
        <Select label="Provider">
          <option>Gemini</option>
          <option>Groq</option>
        </Select>
      </section>

      <section aria-labelledby="table" className="flex flex-col gap-3">
        <h2 id="table" className="font-medium">
          Table and card
        </h2>
        <Card>
          <p className="text-muted text-sm">Mention rate</p>
          <p className="text-2xl font-semibold">
            {formatRate({ numerator: 12, denominator: 15, value: 0.8 })}
          </p>
        </Card>
        <Table>
          <thead>
            <tr>
              <Th>Provider</Th>
              <Th>Mention rate</Th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <Td>Gemini</Td>
              <Td>{formatRate({ numerator: 8, denominator: 10, value: 0.8 })}</Td>
            </tr>
            <tr>
              <Td>Groq</Td>
              <Td>{formatRate({ numerator: 3, denominator: 10, value: 0.3 })}</Td>
            </tr>
          </tbody>
        </Table>
      </section>

      <section aria-labelledby="chart" className="flex flex-col gap-3">
        <h2 id="chart" className="font-medium">
          Chart styling (Recharts)
        </h2>
        <div role="img" aria-label="Mention rate trend by provider" className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={TREND}>
              <CartesianGrid stroke={CHART_GRID_COLOR} />
              <XAxis dataKey="day" stroke={CHART_AXIS_COLOR} />
              <YAxis stroke={CHART_AXIS_COLOR} unit="%" />
              <Legend />
              <Line dataKey="gemini" stroke={CHART_COLORS[0]} strokeWidth={2} dot={false} />
              <Line dataKey="groq" stroke={CHART_COLORS[1]} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section aria-labelledby="states" className="flex flex-col gap-3">
        <h2 id="states" className="font-medium">
          Loading, empty and error states
        </h2>
        <Skeleton className="h-6 w-1/2" />
        <EmptyState
          title="No brands yet"
          description="Add your first brand to start tracking."
          action={<Button>Add brand</Button>}
        />
        <ErrorState
          message="Could not load metrics."
          onRetry={() => toast("Retrying...", "neutral")}
        />
      </section>

      <section aria-labelledby="overlays" className="flex flex-col gap-3">
        <h2 id="overlays" className="font-medium">
          Tabs, modal and toast
        </h2>
        <Tabs
          tabs={[
            { id: "one", label: "Overview", content: <p>Overview content</p> },
            { id: "two", label: "Prompts", content: <p>Prompts content</p> },
          ]}
        />
        <div className="flex gap-2">
          <Button onClick={() => setModalOpen(true)}>Open modal</Button>
          <Button variant="secondary" onClick={() => toast("Saved", "success")}>
            Show toast
          </Button>
        </div>
        <Modal open={modalOpen} title="Example modal" onClose={() => setModalOpen(false)}>
          <p className="text-sm">Press Escape or Close to dismiss.</p>
        </Modal>
      </section>
    </main>
  );
}

export default function DesignPage(): React.JSX.Element {
  return (
    <ToastProvider>
      <Gallery />
    </ToastProvider>
  );
}
