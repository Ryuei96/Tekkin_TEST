import { useState } from 'react'

interface CustomPartInputProps {
  customParts: string[]
  onCustomPartsChange: (parts: string[]) => void
  disabled?: boolean
}

const CustomPartInput = ({ customParts, onCustomPartsChange, disabled = false }: CustomPartInputProps) => {
  const [inputValue, setInputValue] = useState('')

  const handleAddPart = () => {
    if (!inputValue.trim()) return
    
    // カンマ区切りで複数の鉄筋名を処理
    const newParts = inputValue
      .split(',')
      .map(part => part.trim())
      .filter(part => part && !customParts.includes(part))
    
    if (newParts.length > 0) {
      onCustomPartsChange([...customParts, ...newParts])
      setInputValue('')
    }
  }

  const handleRemovePart = (partToRemove: string) => {
    if (disabled) return
    onCustomPartsChange(customParts.filter(part => part !== partToRemove))
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAddPart()
    }
  }

  const handleClearAll = () => {
    if (disabled) return
    onCustomPartsChange([])
  }

  return (
    <div className="custom-part-input">
      <div className="input-header">
        <h3>鉄筋符号入力</h3>
        <div className="input-controls">
          <button
            onClick={handleClearAll}
            disabled={disabled || customParts.length === 0}
            className="clear-button"
          >
            全削除
          </button>
          <span className="part-count">
            {customParts.length}個の鉄筋符号
          </span>
        </div>
      </div>
      
      <div className="input-section">
        <div className="input-group">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="鉄筋符号を入力（例: P1, P2, R1 など）"
            disabled={disabled}
            className="part-input"
          />
          <button
            onClick={handleAddPart}
            disabled={disabled || !inputValue.trim()}
            className="add-button"
          >
            追加
          </button>
        </div>
        <div className="input-help">
          複数の鉄筋符号をカンマ区切りで一度に入力できます（例: P1, P2, R1）
        </div>
      </div>

      {customParts.length > 0 && (
        <div className="parts-list">
          <h4>選択された鉄筋符号:</h4>
          <div className="parts-tags">
            {customParts.map((part) => (
              <div key={part} className="part-tag">
                <span className="part-name">{part}</span>
                <button
                  onClick={() => handleRemovePart(part)}
                  disabled={disabled}
                  className="remove-button"
                  title={`${part}を削除`}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default CustomPartInput