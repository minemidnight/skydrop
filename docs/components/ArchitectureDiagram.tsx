'use client'

import { useState } from 'react'

interface Component {
  id: string
  name: string
  description: string
  type: 'frontend' | 'backend' | 'infrastructure' | 'database'
  connections: string[]
  details: {
    technology: string
    purpose: string
    features: string[]
  }
}

const components: Component[] = [
  {
    id: 'nextjs',
    name: 'Next.js App',
    description: 'Frontend application with SSR and API routes',
    type: 'frontend',
    connections: ['postgres', 'traefik'],
    details: {
      technology: 'Next.js 15 with App Router',
      purpose: 'User interface and API endpoints',
      features: [
        'Server-side rendering',
        'API routes for backend logic',
        'TypeScript for type safety',
        'Tailwind CSS for styling'
      ]
    }
  },
  {
    id: 'postgres',
    name: 'PostgreSQL',
    description: 'Primary database with full-text search',
    type: 'database',
    connections: ['nextjs'],
    details: {
      technology: 'PostgreSQL 16',
      purpose: 'Data persistence and querying',
      features: [
        'ACID compliance',
        'Full-text search capabilities',
        'JSON support for flexible data',
        'Persistent volume storage'
      ]
    }
  },
  {
    id: 'traefik',
    name: 'Traefik',
    description: 'Reverse proxy and load balancer',
    type: 'infrastructure',
    connections: ['nextjs', 'k8s'],
    details: {
      technology: 'Traefik v3.0',
      purpose: 'Traffic routing and SSL termination',
      features: [
        'Automatic HTTPS certificates',
        'Load balancing',
        'Service discovery',
        'Dashboard for monitoring'
      ]
    }
  },
  {
    id: 'k8s',
    name: 'Kubernetes',
    description: 'Container orchestration platform',
    type: 'infrastructure',
    connections: ['traefik', 'nextjs', 'postgres'],
    details: {
      technology: 'k3d (k3s in Docker)',
      purpose: 'Container orchestration and management',
      features: [
        'Declarative configuration',
        'Health checks and restarts',
        'Service networking',
        'Persistent storage'
      ]
    }
  }
]

const typeColors = {
  frontend: 'bg-blue-100 border-blue-300 text-blue-800',
  backend: 'bg-green-100 border-green-300 text-green-800',
  infrastructure: 'bg-purple-100 border-purple-300 text-purple-800',
  database: 'bg-orange-100 border-orange-300 text-orange-800'
}

export function ArchitectureDiagram() {
  const [selectedComponent, setSelectedComponent] = useState<Component | null>(null)
  const [hoveredComponent, setHoveredComponent] = useState<string | null>(null)

  const getConnectionOpacity = (componentId: string) => {
    if (!hoveredComponent) return 0.3
    if (hoveredComponent === componentId) return 1
    const hoveredComp = components.find(c => c.id === hoveredComponent)
    if (hoveredComp?.connections.includes(componentId)) return 0.8
    return 0.1
  }

  return (
    <div className="border rounded-lg overflow-hidden bg-white dark:bg-gray-900">
      <div className="p-6">
        <h3 className="font-semibold text-lg mb-4">Interactive Architecture</h3>
        
        <div className="grid grid-cols-2 gap-8 mb-6">
          {/* Architecture Diagram */}
          <div className="relative h-80 bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
            <svg className="w-full h-full" viewBox="0 0 400 300">
              {/* Connections */}
              <defs>
                <marker id="arrowhead" markerWidth="10" markerHeight="7" 
                        refX="9" refY="3.5" orient="auto">
                  <polygon points="0 0, 10 3.5, 0 7" fill="#6b7280" />
                </marker>
              </defs>
              
              {/* Connection lines */}
              <line x1="200" y1="60" x2="200" y2="120" 
                    stroke="#6b7280" strokeWidth="2" markerEnd="url(#arrowhead)"
                    opacity={getConnectionOpacity('traefik')} />
              <line x1="200" y1="160" x2="200" y2="220" 
                    stroke="#6b7280" strokeWidth="2" markerEnd="url(#arrowhead)"
                    opacity={getConnectionOpacity('nextjs')} />
              <line x1="160" y1="240" x2="120" y2="240" 
                    stroke="#6b7280" strokeWidth="2" markerEnd="url(#arrowhead)"
                    opacity={getConnectionOpacity('postgres')} />
              
              {/* Components */}
              {[
                { id: 'traefik', x: 150, y: 40, width: 100, height: 40 },
                { id: 'nextjs', x: 150, y: 140, width: 100, height: 40 },
                { id: 'postgres', x: 50, y: 220, width: 80, height: 40 },
                { id: 'k8s', x: 300, y: 120, width: 80, height: 120 }
              ].map(({ id, x, y, width, height }) => {
                const component = components.find(c => c.id === id)!
                return (
                  <g key={id}>
                    <rect
                      x={x} y={y} width={width} height={height}
                      className={`${typeColors[component.type]} cursor-pointer transition-all`}
                      rx="8"
                      onMouseEnter={() => setHoveredComponent(id)}
                      onMouseLeave={() => setHoveredComponent(null)}
                      onClick={() => setSelectedComponent(component)}
                      opacity={hoveredComponent && hoveredComponent !== id ? 0.6 : 1}
                    />
                    <text
                      x={x + width/2} y={y + height/2}
                      textAnchor="middle" dominantBaseline="middle"
                      className="text-sm font-medium fill-current pointer-events-none"
                    >
                      {component.name}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>

          {/* Component Details */}
          <div className="space-y-4">
            {selectedComponent ? (
              <div className="p-4 border rounded-lg">
                <div className="flex items-center gap-2 mb-3">
                  <div className={`px-2 py-1 rounded text-xs font-medium ${typeColors[selectedComponent.type]}`}>
                    {selectedComponent.type}
                  </div>
                  <h4 className="font-semibold">{selectedComponent.name}</h4>
                </div>
                
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                  {selectedComponent.description}
                </p>
                
                <div className="space-y-2">
                  <div>
                    <span className="font-medium text-sm">Technology:</span>
                    <span className="ml-2 text-sm">{selectedComponent.details.technology}</span>
                  </div>
                  
                  <div>
                    <span className="font-medium text-sm">Purpose:</span>
                    <span className="ml-2 text-sm">{selectedComponent.details.purpose}</span>
                  </div>
                  
                  <div>
                    <span className="font-medium text-sm">Key Features:</span>
                    <ul className="mt-1 ml-4 text-sm space-y-1">
                      {selectedComponent.details.features.map((feature, index) => (
                        <li key={index} className="list-disc">{feature}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 border rounded-lg text-center text-gray-500">
                Click on a component to see details
              </div>
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-sm">
          {Object.entries(typeColors).map(([type, className]) => (
            <div key={type} className="flex items-center gap-2">
              <div className={`w-4 h-4 rounded ${className}`}></div>
              <span className="capitalize">{type}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}