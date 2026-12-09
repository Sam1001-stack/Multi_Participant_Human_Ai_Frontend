import { useContext } from 'react'
import { ExperimentContext } from '@/context/ExperimentContext'

export function useExperiment() {
  const context = useContext(ExperimentContext)
  if (!context) throw new Error('useExperiment must be used inside <ExperimentProvider>')
  return context
}
