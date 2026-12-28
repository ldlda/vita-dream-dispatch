import { useState, type ReactNode } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface SpecSheetProps {
  calibration?: ReactNode;
  governance?: ReactNode;
  rollout?: ReactNode;
}

const SPEC_TABS = [
  { id: 'calibration', label: 'Credit calibration over time' },
  { id: 'governance', label: 'RBAC & anti-abuse spec' },
  { id: 'rollout', label: '90-day rollout & kill switches' },
] as const;

type SpecTabId = (typeof SPEC_TABS)[number]['id'];

export function SpecSheet({ calibration, governance, rollout }: SpecSheetProps) {
  const [tab, setTab] = useState<SpecTabId>('calibration');

  return (
    <div id="spec-sheet" className="my-6 rounded-xl border border-[var(--vl-border)] bg-white p-4 sm:p-5">
      <div className="sm:hidden mb-4">
        <Select value={tab} onValueChange={(v) => setTab(v as SpecTabId)}>
          <SelectTrigger className="w-full bg-[var(--vl-paper)]">
            <SelectValue placeholder="Choose spec view" />
          </SelectTrigger>
          <SelectContent>
            {SPEC_TABS.map((t) => (
              <SelectItem key={t.id} value={t.id}>
                {t.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as SpecTabId)}>
        <TabsList className="hidden sm:grid sm:grid-cols-3 w-full mb-4 group-data-[orientation=horizontal]/tabs:h-auto p-1 bg-[var(--vl-surface-subtle)]">
          {SPEC_TABS.map((t) => (
            <TabsTrigger
              key={t.id}
              value={t.id}
              className="py-2 text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[var(--vl-ink)]"
            >
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="calibration" className="mt-0 vl-slot-prose">
          {calibration}
        </TabsContent>
        <TabsContent value="governance" className="mt-0 vl-slot-prose">
          {governance}
        </TabsContent>
        <TabsContent value="rollout" className="mt-0 vl-slot-prose">
          {rollout}
        </TabsContent>
      </Tabs>
    </div>
  );
}
