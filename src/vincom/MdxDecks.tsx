import { useState, type ReactNode } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export interface TabDeckItem {
  id: string;
  label: string;
}

export interface MdxTabDeckProps {
  ariaLabel: string;
  items: TabDeckItem[];
  desktopCols?: 3 | 4;
  [slotName: string]: unknown;
}

export function MdxTabDeck({
  ariaLabel,
  items,
  desktopCols = 3,
  ...slots
}: MdxTabDeckProps) {
  const [active, setActive] = useState(items[0]?.id ?? '');

  const gridClass =
    desktopCols === 4
      ? 'hidden sm:grid sm:w-full sm:grid-cols-2 lg:grid-cols-4 group-data-[orientation=horizontal]/tabs:h-auto gap-1 p-1'
      : 'hidden sm:grid sm:w-full sm:grid-cols-3 group-data-[orientation=horizontal]/tabs:h-auto gap-1 p-1';

  return (
    <Tabs value={active} onValueChange={setActive}>
      <div className="mb-2 sm:hidden">
        <Select value={active} onValueChange={setActive}>
          <SelectTrigger className="w-full bg-white" aria-label={ariaLabel}>
            <SelectValue placeholder={ariaLabel} />
          </SelectTrigger>
          <SelectContent position="popper">
            {items.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <TabsList className={gridClass}>
        {items.map((item) => (
          <TabsTrigger
            key={item.id}
            value={item.id}
            className="h-auto whitespace-normal py-2 px-3 text-sm"
          >
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>

      {items.map((item) => (
        <TabsContent key={item.id} value={item.id}>
          <div className="vc-panel vc-mdx-panel" style={{ marginTop: '12px' }}>
            {slots[item.id] as ReactNode}
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}

export interface AccordionDeckItem {
  id: string;
  badge: string;
  title: string;
}

export interface MdxAccordionDeckProps {
  heading: string;
  subtitle: string;
  items: AccordionDeckItem[];
  [slotName: string]: unknown;
}

export function MdxAccordionDeck({
  heading,
  subtitle,
  items,
  ...slots
}: MdxAccordionDeckProps) {
  return (
    <div className="vc-panel">
      <div style={{ marginBottom: '10px' }}>
        <h3
          style={{
            margin: '0 0 4px',
            fontFamily: 'var(--font-display)',
            fontSize: '1.2rem',
            fontWeight: 600,
          }}
        >
          {heading}
        </h3>
        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--vc-muted)' }}>{subtitle}</p>
      </div>

      <Accordion type="single" collapsible defaultValue={items[0]?.id}>
        {items.map((item) => (
          <AccordionItem key={item.id} value={item.id}>
            <AccordionTrigger className="text-left text-sm font-semibold py-3">
              <span style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <Badge variant="outline" className="w-fit text-[11px] font-medium">
                  {item.badge}
                </Badge>
                <span>{item.title}</span>
              </span>
            </AccordionTrigger>
            <AccordionContent className="vc-mdx-accordion text-sm pb-3 text-[#26272b]">
              {slots[item.id] as ReactNode}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
