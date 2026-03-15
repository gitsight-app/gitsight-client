import { ReactFlow, Background, Controls, MiniMap, useNodesState, useEdgesState, ReactFlowProvider, BackgroundVariant } from '@xyflow/react';
import { useMemo, useEffect } from 'react';
import PipelineNode from '@/components/pipelines/PipelineNode';
import { initialNodes, initialEdges } from '@/components/pipelines/pipelineUtils';
import { MainLayout } from '@/components/layout/MainLayout';

import '@xyflow/react/dist/style.css';

const DataPipelinePage = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [setNodes, setEdges]);

  const nodeTypes = useMemo(() => ({ pipelineNode: PipelineNode }), []);

  return (
    <MainLayout>
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="mb-8 pt-4">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">데이터 파이프라인</h1>
          <p className="text-slate-500 mt-2">데이터 파이프라인을 시각화합니다.</p>
        </div>

        <div className="w-full h-[75vh] border rounded-lg shadow-sm">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ maxZoom: 1.2, padding: 0.1 }}
            className="bg-white"
          >
            <Controls />
            <MiniMap />
            <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
          </ReactFlow>
        </div>
      </div>
    </MainLayout>
  );
};


const DataPipelinePageWrapper = () => (
  <ReactFlowProvider>
    <DataPipelinePage />
  </ReactFlowProvider>
)

export default DataPipelinePageWrapper;
