import { useState, type ReactNode } from 'react';
import { cn } from 'cn';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export interface MdxTabDeckItem {
  id: string;
  label: string;
}

export interface MdxTabDeckProps {
  ariaLabel: string;
  items: readonly MdxTabDeckItem[];
  desktopCols?: 2 | 3 | 4;
  defaultValue?: string;
  id?: string;
  className?: string;
  selectTriggerClassName?: string;
  listClassName?: string;
  triggerClassName?: string;
  panelClassName?: string;
  [slotName: string]: unknown;
}

const DESKTOP_GRID_BY_COLS: Record<2 | 3 | 4, string> = {
  2: 'hidden sm:grid sm:w-full sm:grid-cols-2 gap-1 p-1',
  3: 'hidden sm:grid sm:w-full sm:grid-cols-3 gap-1 p-1',
  4: 'hidden sm:grid sm:w-full sm:grid-cols-2 lg:grid-cols-4 gap-1 p-1',
};

/**
 * Responsive tabbed container for Astro MDX named slots (`<div slot="id">...Markdown...</div>`).
 * Renders a shadcn Select below 640px (avoiding horizontal tab clipping on Mobile Safari)
 * and a multi-column shadcn TabsList on desktop.
 */
export function MdxTabDeck({
  ariaLabel,
  items,
  desktopCols,
  defaultValue,
  id,
  className,
  selectTriggerClassName,
  listClassName,
  triggerClassName,
  panelClassName,
  ...slots
}: MdxTabDeckProps) {
  const [active, setActive] = useState(defaultValue ?? items[0]?.id ?? '');
  const cols: 2 | 3 | 4 =
    desktopCols ?? (items.length <= 2 ? 2 : items.length === 3 ? 3 : 4);

  return (
    <div id={id} className={className}>
      <Tabs value={active} onValueChange={setActive}>
        <div className="mb-2 sm:hidden">
          <Select value={active} onValueChange={setActive}>
            <SelectTrigger
              className={cn('w-full bg-background', selectTriggerClassName)}
              aria-label={ariaLabel}
            >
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

        <TabsList className={cn(DESKTOP_GRID_BY_COLS[cols], listClassName)}>
          {items.map((item) => (
            <TabsTrigger
              key={item.id}
              value={item.id}
              className={cn(
                'h-auto whitespace-normal py-2 px-3 text-sm',
                triggerClassName,
              )}
            >
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {items.map((item) => (
          <TabsContent key={item.id} value={item.id}>
            <div className={cn('mt-3', panelClassName)}>
              {slots[item.id] as ReactNode}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
