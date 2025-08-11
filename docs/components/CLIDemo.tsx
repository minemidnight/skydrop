'use client'

import { useState } from 'react'

interface CLICommand {
  command: string
  description: string
  output: string[]
  type: 'safe' | 'destructive'
}

const commands: CLICommand[] = [
  {
    command: 'sd setup',
    description: 'Complete environment setup',
    type: 'safe',
    output: [
      '🔍 Checking prerequisites...',
      '✅ Docker is running',
      '✅ kubectl is available',
      '✅ k3d is installed',
      '🚀 Creating k3d cluster...',
      '📦 Deploying PostgreSQL...',
      '🏗️  Building application image...',
      '🚀 Deploying SkyDrop application...',
      '🌐 Configuring local domains...',
      '✅ Setup complete!',
      '',
      '🌍 Access your environment:',
      '  • App: https://app.local.skydrop.zone',
      '  • Admin: https://admin.local.skydrop.zone',
      '  • Traefik: https://traefik.local.skydrop.zone'
    ]
  },
  {
    command: 'sd status',
    description: 'Check system health',
    type: 'safe',
    output: [
      '🔍 Checking system status...',
      '',
      '📊 Cluster Status:',
      '  ✅ k3d cluster: running',
      '  ✅ Nodes: 1/1 ready',
      '',
      '🚀 Application Status:',
      '  ✅ skydrop-app: 1/1 ready',
      '  ✅ postgres: 1/1 ready',
      '  ✅ traefik: 1/1 ready',
      '',
      '🌐 Service Endpoints:',
      '  ✅ https://app.local.skydrop.zone (200 OK)',
      '  ✅ https://admin.local.skydrop.zone (200 OK)',
      '  ✅ Database connection: healthy',
      '',
      '💾 Resource Usage:',
      '  • CPU: 15% (0.3/2.0 cores)',
      '  • Memory: 45% (1.8/4.0 GB)',
      '  • Storage: 12% (2.4/20 GB)'
    ]
  },
  {
    command: 'sd deploy --watch',
    description: 'Deploy with file watching',
    type: 'safe',
    output: [
      '🔍 Starting deployment with file watching...',
      '🏗️  Building application image...',
      '📦 Pushing to local registry...',
      '🚀 Updating deployment...',
      '✅ Deployment successful!',
      '',
      '👀 Watching for file changes...',
      '  • Watching: packages/web/src/**/*',
      '  • Watching: packages/web/prisma/**/*',
      '  • Watching: infrastructure/**/*',
      '',
      '🔄 File change detected: packages/web/src/app/page.tsx',
      '🏗️  Rebuilding application...',
      '🚀 Hot reload complete (2.3s)',
      '',
      '✨ Ready for development!'
    ]
  }
]

export function CLIDemo() {
  const [selectedCommand, setSelectedCommand] = useState<CLICommand>(commands[0]!)
  const [isRunning, setIsRunning] = useState(false)
  const [currentOutput, setCurrentOutput] = useState<string[]>([])

  const runCommand = async (command: CLICommand) => {
    setSelectedCommand(command)
    setIsRunning(true)
    setCurrentOutput([])

    // Simulate command execution with realistic timing
    for (let i = 0; i < command.output.length; i++) {
      await new Promise(resolve => setTimeout(resolve, Math.random() * 300 + 100))
      const line = command.output[i]
      if (line !== undefined) {
        setCurrentOutput(prev => [...prev, line])
      }
    }

    setIsRunning(false)
  }

  return (
    <div className="border rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-900">
      <div className="border-b bg-gray-100 dark:bg-gray-800 p-4">
        <h3 className="font-semibold text-lg mb-3">Interactive CLI Demo</h3>
        <div className="flex flex-wrap gap-2">
          {commands.map((cmd) => (
            <button
              key={cmd.command}
              onClick={() => runCommand(cmd)}
              disabled={isRunning}
              className={`px-3 py-1 rounded text-sm font-mono transition-colors ${
                selectedCommand.command === cmd.command
                  ? 'bg-blue-500 text-white'
                  : 'bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600'
              } ${
                cmd.type === 'destructive' 
                  ? 'border-red-200 text-red-700 dark:text-red-400' 
                  : 'border-gray-200'
              } border disabled:opacity-50`}
            >
              {cmd.command}
            </button>
          ))}
        </div>
      </div>
      
      <div className="p-4">
        <div className="mb-2 text-sm text-gray-600 dark:text-gray-400">
          {selectedCommand.description}
          {selectedCommand.type === 'destructive' && (
            <span className="ml-2 text-red-500 font-medium">⚠️ Destructive</span>
          )}
        </div>
        
        <div className="bg-black text-green-400 font-mono text-sm p-4 rounded min-h-[200px] max-h-[400px] overflow-y-auto">
          <div className="mb-2">
            <span className="text-blue-400">$</span> {selectedCommand.command}
          </div>
          {currentOutput.map((line, index) => (
            <div key={index} className="whitespace-pre-wrap">
              {line}
            </div>
          ))}
          {isRunning && (
            <div className="inline-block w-2 h-4 bg-green-400 animate-pulse ml-1"></div>
          )}
        </div>
      </div>
    </div>
  )
}