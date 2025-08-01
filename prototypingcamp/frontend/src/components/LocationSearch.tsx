import { useState } from 'react'
import type { LocationSearchResult } from '../types'

interface LocationSearchProps {
  disabled?: boolean
  onSearchStart?: () => void
  onSearchComplete?: (result: LocationSearchResult) => void
  onSearchError?: (error: string) => void
}

const LocationSearch = ({ 
  disabled = false, 
  onSearchStart, 
  onSearchComplete, 
  onSearchError 
}: LocationSearchProps) => {
  const [partNumber, setPartNumber] = useState('')
  const [searching, setSearching] = useState(false)
  const [result, setResult] = useState<LocationSearchResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [searchHistory, setSearchHistory] = useState<string[]>([])

  // よく使われる鉄筋符号の例
  const commonParts = ['P1', 'P2', 'P3', 'P4', 'P5', 'P10', 'P53', 'R1', 'R2', 'S1']

  const handleSearch = async () => {
    if (!partNumber.trim()) {
      setError('鉄筋符号を入力してください')
      return
    }

    setSearching(true)
    setError(null)
    setResult(null)
    
    // 親コンポーネントに検索開始を通知
    onSearchStart?.()

    try {
      const response = await fetch('/api/search-location', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          part_number: partNumber.trim()
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || '記載箇所調査に失敗しました')
      }

      const data = await response.json()
      setResult(data)

      if (data.status === 'error') {
        const errorMsg = data.error || '調査中にエラーが発生しました'
        setError(errorMsg)
        onSearchError?.(errorMsg)
      } else if (data.status === 'success') {
        // 検索履歴に追加（重複を避ける）
        const trimmedPart = partNumber.trim()
        setSearchHistory(prev => {
          const filtered = prev.filter(p => p !== trimmedPart)
          return [trimmedPart, ...filtered].slice(0, 5) // 最新5件まで保持
        })
        
        // 親コンポーネントに結果を通知
        onSearchComplete?.(data)
      }

    } catch (error) {
      console.error('記載箇所調査エラー:', error)
      const errorMsg = error instanceof Error ? error.message : '調査中にエラーが発生しました'
      setError(errorMsg)
      onSearchError?.(errorMsg)
    } finally {
      setSearching(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSearch()
    }
  }

  const handleClear = () => {
    setPartNumber('')
    setResult(null)
    setError(null)
  }

  const handleQuickSearch = (part: string) => {
    setPartNumber(part)
    setError(null)
  }

  const formatSearchResult = (text: string) => {
    // 結果テキストを構造化して表示しやすくする
    const lines = text.split('\n')
    const sections: { [key: string]: string[] } = {}
    let currentSection = 'その他'
    
    lines.forEach(line => {
      const trimmedLine = line.trim()
      if (trimmedLine.startsWith('###') || trimmedLine.startsWith('**')) {
        currentSection = trimmedLine.replace(/[#*]/g, '').trim()
        sections[currentSection] = []
      } else if (trimmedLine) {
        if (!sections[currentSection]) {
          sections[currentSection] = []
        }
        sections[currentSection].push(trimmedLine)
      }
    })

    return sections
  }

  return (
    <div className="location-search">
      <div className="search-header">
        <h3>鉄筋記載箇所調査</h3>
        <p className="search-description">
          指定した鉄筋符号が図面のどこに記載されているかを詳細に調査します
        </p>
      </div>

      <div className="search-input-section">
        <div className="search-input-group">
          <input
            type="text"
            value={partNumber}
            onChange={(e) => setPartNumber(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="調査する鉄筋符号を入力（例: P53）"
            disabled={disabled || searching}
            className="search-input"
          />
          <button
            onClick={handleSearch}
            disabled={disabled || searching || !partNumber.trim()}
            className="search-button"
          >
            {searching ? '調査中...' : '記載箇所を調査'}
          </button>
          {(result || error) && (
            <button
              onClick={handleClear}
              disabled={disabled || searching}
              className="clear-search-button"
            >
              クリア
            </button>
          )}
        </div>

        {/* よく使われる鉄筋符号のクイック選択 */}
        <div className="quick-select-section">
          <div className="quick-select-label">よく使われる鉄筋符号:</div>
          <div className="quick-select-buttons">
            {commonParts.map((part) => (
              <button
                key={part}
                onClick={() => handleQuickSearch(part)}
                disabled={disabled || searching}
                className={`quick-select-button ${partNumber === part ? 'selected' : ''}`}
              >
                {part}
              </button>
            ))}
          </div>
        </div>

        {/* 検索履歴 */}
        {searchHistory.length > 0 && (
          <div className="search-history-section">
            <div className="search-history-label">最近の検索:</div>
            <div className="search-history-buttons">
              {searchHistory.map((part, index) => (
                <button
                  key={`${part}-${index}`}
                  onClick={() => handleQuickSearch(part)}
                  disabled={disabled || searching}
                  className="history-button"
                >
                  {part}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="search-error">
          <strong>エラー:</strong> {error}
        </div>
      )}

      {result && result.status === 'success' && (
        <div className="search-success-message">
          <div className="success-icon">✅</div>
          <div className="success-text">
            <strong>{result.part_number}</strong> の調査が完了しました。
            <br />
            結果は右側の分析結果エリアに表示されます。
          </div>
        </div>
      )}

      {searching && (
        <div className="search-loading">
          <div className="search-spinner"></div>
          <p>図面を詳細に調査しています。しばらくお待ちください...</p>
        </div>
      )}
    </div>
  )
}

export default LocationSearch