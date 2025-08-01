import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [message, setMessage] = useState('Loading...')

  useEffect(() => {
    setMessage('PDF分析システムが読み込まれました！')
  }, [])

  return (
    <div className="app">
      <header className="app-header">
        <h1>PDF分析システム</h1>
        <div className="status-indicator online">
          <div className="status-dot online"></div>
          <span className="status-text">テスト中</span>
        </div>
      </header>

      <main className="app-main">
        <div className="control-panel">
          <div className="analysis-mode">
            <h2>分析モード</h2>
            <div className="mode-buttons">
              <button className="active">
                全部品分析 (P1-P12)
              </button>
              <button>
                選択部品分析
              </button>
            </div>
          </div>

          <div className="action-buttons">
            <button className="analyze-button">
              全部品を分析
            </button>
          </div>

          <div style={{ marginTop: '1rem', padding: '1rem', background: '#e8f5e8', borderRadius: '4px' }}>
            <strong>ステータス:</strong> {message}
          </div>
        </div>

        <div className="analysis-results">
          <div className="results-placeholder">
            <p>分析を開始するには、左側のボタンをクリックしてください。</p>
          </div>
        </div>
      </main>
    </div>
  )
}

export default App