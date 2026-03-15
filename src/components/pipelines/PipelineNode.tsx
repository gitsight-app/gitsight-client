import { Handle, Position, type NodeProps } from '@xyflow/react';
import { memo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '../ui/separator';

export type PipelineNodeData = {
  label: string;
  events?: number;
  timestamp?: Date;
  layer: string;
  description?: string;
  schema?: { column: string; type: string }[];
  partitionKey?: string;
};

const PipelineNode = ({ data }: NodeProps) => {
  const { label, events, timestamp, description, schema, partitionKey } = data as PipelineNodeData;
  const [isOpen, setIsOpen] = useState(false);

  const formattedEvents = events?.toLocaleString() ?? 'N/A';

  let formattedTime = '';
  if (timestamp) {
    const localTime = new Date(timestamp);
    const year = localTime.getFullYear();
    const month = String(localTime.getMonth() + 1).padStart(2, '0');
    const day = String(localTime.getDate()).padStart(2, '0');
    formattedTime = `${year}-${month}-${day}`;
  }

  const hasPopoverContent = !!description || (schema && schema.length > 0) || events !== undefined;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <div onMouseEnter={() => hasPopoverContent && setIsOpen(true)} onMouseLeave={() => setIsOpen(false)}>
        <PopoverTrigger asChild>
          <Card className="min-w-[220px] max-w-xs shadow-md bg-white/80 backdrop-blur-sm cursor-pointer">
            <Handle type="target" position={Position.Left} className="!bg-gray-400" />
            <CardHeader className="p-3">
              <CardTitle className="text-sm font-medium text-center">{label}</CardTitle>
            </CardHeader>
            {events !== undefined && timestamp && (
              <CardContent className="p-3 pt-0">
                <Badge variant="secondary" className="w-full justify-center text-xs font-normal">
                  {formattedEvents} events / {formattedTime}
                </Badge>
              </CardContent>
            )}
            <Handle type="source" position={Position.Right} className="!bg-gray-400" />
          </Card>
        </PopoverTrigger>
      </div>

      {hasPopoverContent && (
        <PopoverContent className="w-80 bg-white" side="bottom">
          <div className="grid gap-4">
            <div className="space-y-2">
              <h4 className="font-medium leading-none">{label}</h4>
              {description && <p className="text-sm text-muted-foreground">{description}</p>}
            </div>
            {events !== undefined && (
                <div className="flex items-center">
                  <span className="text-sm text-muted-foreground">Events</span>
                  <Badge variant="secondary" className="ml-auto font-mono">
                    {formattedEvents} rows/day
                  </Badge>
                </div>
              )}
            {partitionKey && (
              <div className="flex items-center">
                <span className="text-sm text-muted-foreground">Partition By</span>
                <Badge variant="outline" className="ml-auto font-mono">{partitionKey}</Badge>
              </div>
            )}
            {schema && schema.length > 0 && (
              <div className="grid gap-2">
                <Separator />
                <h5 className="font-semibold text-sm">Schema</h5>
                <div className="flex flex-col gap-1.5 text-sm">
                  {schema.map((col, index) => (
                    <div key={index} className="flex justify-between items-center">
                      <span className="text-muted-foreground font-mono text-xs">{col.column}</span>
                      <Badge variant="outline" className="font-mono text-xs">{col.type}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </PopoverContent>
      )}
    </Popover>
  );
};

export default memo(PipelineNode);




