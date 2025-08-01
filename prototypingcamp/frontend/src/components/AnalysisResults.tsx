import type { AnalysisResult, AnalysisStatus } from '../types'

interface AnalysisResultsProps {
  results: AnalysisResult[]
  status: AnalysisStatus
  locationSearchResult?: any
  locationSearching?: boolean
}

const AnalysisResults = ({ results, status, locationSearchResult, locationSearching }: AnalysisResultsProps) => {
  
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
  // 記載箇所調査中の場合
  if (locationSearching) {
    return (
      <div className="analysis-results">
        <div className="loading-indicator">
          <div className="spinner"></div>
          <p>鉄筋記載箇所を詳細に調査しています。しばらくお待ちください...</p>
        </div>
      </div>
    )
  }

  // 記載箇所調査結果がある場合
  if (locationSearchResult && locationSearchResult.status === 'success' && locationSearchResult.search_result) {
    const sections = formatSearchResult(locationSearchResult.search_result)
    
    return (
      <div className="analysis-results">
        <div className="results-header">
          <h2>📋 記載箇所調査結果</h2>
          <div className="results-summary">
            <span className="search-target">対象: {locationSearchResult.part_number}</span>
            <span className="search-timestamp">
              調査完了: {new Date().toLocaleString('ja-JP')}
            </span>
          </div>
        </div>

        <div className="location-search-results">
          {Object.entries(sections).map(([sectionName, lines]) => (
            <div key={sectionName} className="location-result-section">
              <h3 className="location-section-title">{sectionName}</h3>
              <div className="location-section-content">
                {lines.map((line, index) => (
                  <p key={index} className="location-section-line">{line}</p>
                ))}
              </div>
            </div>
          ))}
          
          {/* 元のテキストも表示（折りたたみ可能） */}
          <details className="location-raw-result">
            <summary>元の調査結果テキストを表示</summary>
            <pre className="location-result-text">{locationSearchResult.search_result}</pre>
          </details>
        </div>
      </div>
    )
  }

  if (status === 'idle') {
    return (
      <div className="analysis-results">
        <div className="results-placeholder">
          <p>分析を開始するには、上記のボタンをクリックしてください。</p>
        </div>
      </div>
    )
  }

  if (status === 'loading') {
    return (
      <div className="analysis-results">
        <div className="loading-indicator">
          <div className="spinner"></div>
          <p>分析中です。しばらくお待ちください...</p>
        </div>
      </div>
    )
  }

  if (results.length === 0 && status === 'error') {
    return (
      <div className="analysis-results">
        <div className="error-state">
          <p>分析結果を取得できませんでした。</p>
        </div>
      </div>
    )
  }

  const successResults = results.filter(r => r.status === 'success')
  const errorResults = results.filter(r => r.status === 'error')

  return (
    <div className="analysis-results">
      <div className="results-header">
        <h2>分析結果</h2>
        <div className="results-summary">
          <span className="success-count">成功: {successResults.length}</span>
          {errorResults.length > 0 && (
            <span className="error-count">エラー: {errorResults.length}</span>
          )}
        </div>
      </div>

      <div className="results-list">
        {results.map((result) => (
          <div key={result.part_number} className={`result-item ${result.status}`}>
            <div className="result-header">
              <h3>{result.part_number}</h3>
              <span className={`status-badge ${result.status}`}>
                {result.status === 'success' ? '成功' : 'エラー'}
              </span>
            </div>
            
            <div className="result-content">
              {result.status === 'success' && result.analysis_text ? (
                <div className="analysis-text">
                  <pre>{result.analysis_text}</pre>
                </div>
              ) : result.status === 'error' && result.error ? (
                <div className="error-text">
                  <strong>エラー:</strong> {result.error}
                </div>
              ) : (
                <div className="no-content">
                  結果が取得できませんでした。
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default AnalysisResults