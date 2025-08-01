import type { PartSelection } from '../types'

interface PartSelectorProps {
  partSelection: PartSelection
  onPartSelectionChange: (selection: PartSelection) => void
  disabled?: boolean
}

const PartSelector = ({ partSelection, onPartSelectionChange, disabled = false }: PartSelectorProps) => {
  const parts = Array.from({ length: 12 }, (_, i) => `P${i + 1}`)

  const handlePartToggle = (part: string) => {
    if (disabled) return
    
    onPartSelectionChange({
      ...partSelection,
      [part]: !partSelection[part]
    })
  }

  const handleSelectAll = () => {
    if (disabled) return
    
    const allSelected = parts.reduce((acc, part) => {
      acc[part] = true
      return acc
    }, {} as PartSelection)
    
    onPartSelectionChange(allSelected)
  }

  const handleSelectNone = () => {
    if (disabled) return
    
    onPartSelectionChange({})
  }

  const selectedCount = Object.values(partSelection).filter(Boolean).length

  return (
    <div className="part-selector">
      <div className="selector-header">
        <h3>標準鉄筋選択 (P1-P12)</h3>
        <div className="selector-controls">
          <button
            onClick={handleSelectAll}
            disabled={disabled}
            className="select-button"
          >
            全選択
          </button>
          <button
            onClick={handleSelectNone}
            disabled={disabled}
            className="select-button"
          >
            全解除
          </button>
          <span className="selection-count">
            {selectedCount}/12 選択中
          </span>
        </div>
      </div>
      
      <div className="parts-grid">
        {parts.map((part) => (
          <label key={part} className={`part-checkbox ${disabled ? 'disabled' : ''}`}>
            <input
              type="checkbox"
              checked={partSelection[part] || false}
              onChange={() => handlePartToggle(part)}
              disabled={disabled}
            />
            <span className="part-label">{part}</span>
          </label>
        ))}
      </div>
    </div>
  )
}

export default PartSelector