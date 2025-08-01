import { useState, useEffect } from 'react'
import { pdfAnalysisApi } from './api/client'
import type { AnalysisResult, PartSelection, AnalysisStatus, AnalysisMode } from './types'
import PartSelector from './components/PartSelector'
import CustomPartInput from './components/CustomPartInput'
import AnalysisResults from './components/AnalysisResults'
import StatusIndicator from './components/StatusIndicator'
import PDFUploader from './components/PDFUploader'
import LocationSearch from './components/LocationSearch'
import './App.css'

function App() {
  const [analysisStatus, setAnalysisStatus] = useState<AnalysisStatus>('idle')
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('all')
  const [showLocationSearch, setShowLocationSearch] = useState(false)
  const [partSelection, setPartSelection] = useState<PartSelection>({})
  const [customParts, setCustomParts] = useState<string[]>([])
  const [results, setResults] = useState<AnalysisResult[]>([])
  const [error, setError] = useState<string | null>(null)
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking')
  const [pdfFiles, setPdfFiles] = useState<any[]>([])
  const [currentPdfFile, setCurrentPdfFile] = useState<string | null>(null)
  const [showPdfUploader, setShowPdfUploader] = useState(false)
  const [locationSearchResult, setLocationSearchResult] = useState<any>(null)
  const [locationSearching, setLocationSearching] = useState(false)

  // 初期化時にAPIの状態をチェック
  useEffect(() => {
    checkApiStatus()
    loadPdfFiles()
  }, [])

  const loadPdfFiles = async () => {
    try {
      const response = await fetch('/api/pdf-files')
      if (response.ok) {
        const data = await response.json()
        setPdfFiles(data.files)
        setCurrentPdfFile(data.current_file)
      }
    } catch (error) {
      console.error('PDFファイルリスト取得エラー:', error)
    }
  }



  const checkApiStatus = async () => {
    try {
      console.log('API接続チェック開始...')
      const response = await pdfAnalysisApi.healthCheck()
      console.log('API接続成功:', response)
      setApiStatus('online')
    } catch (error) {
      console.error('API接続エラー:', error)
      setApiStatus('offline')
    }
  }

  // 全部品分析
  const handleAnalyzeAll = async () => {
    console.log('全部品分析開始...')
    setAnalysisStatus('loading')
    setError(null)
    setResults([])

    try {
      console.log('API呼び出し中...')
      const response = await pdfAnalysisApi.analyzeAllParts()
      console.log('API応答:', response)
      
      if (response.status === 'success' || response.status === 'partial_success') {
        const analysisResults: AnalysisResult[] = []
        
        if (response.results) {
          Object.entries(response.results).forEach(([partNumber, result]: [string, any]) => {
            if (result.error) {
              analysisResults.push({
                part_number: partNumber,
                status: 'error',
                error: result.error
              })
            } else if (result.output?.message?.content?.[0]?.text) {
              analysisResults.push({
                part_number: partNumber,
                status: 'success',
                analysis_text: result.output.message.content[0].text
              })
            }
          })
        }
        
        setResults(analysisResults)
        setAnalysisStatus('success')
      } else {
        throw new Error(response.message || '分析に失敗しました')
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : '分析中にエラーが発生しました')
      setAnalysisStatus('error')
    }
  }

  // 選択鉄筋分析
  const handleAnalyzeSelected = async () => {
    const selectedStandardParts = Object.entries(partSelection)
      .filter(([_, selected]) => selected)
      .map(([part, _]) => part)

    const allSelectedParts = [...selectedStandardParts, ...customParts]

    if (allSelectedParts.length === 0) {
      setError('分析する鉄筋を選択または入力してください')
      return
    }

    setAnalysisStatus('loading')
    setError(null)
    setResults([])

    try {
      console.log('API呼び出し中...', allSelectedParts)
      const response = await pdfAnalysisApi.analyzeSpecificParts(allSelectedParts)
      console.log('API応答:', response)
      
      if (response.status === 'success' || response.status === 'partial_success') {
        const analysisResults: AnalysisResult[] = []
        
        if (response.results) {
          Object.entries(response.results).forEach(([partNumber, result]: [string, any]) => {
            if (result.error) {
              analysisResults.push({
                part_number: partNumber,
                status: 'error',
                error: result.error
              })
            } else if (result.output?.message?.content?.[0]?.text) {
              analysisResults.push({
                part_number: partNumber,
                status: 'success',
                analysis_text: result.output.message.content[0].text
              })
            }
          })
        }
        
        setResults(analysisResults)
        setAnalysisStatus('success')
      } else {
        throw new Error(response.message || '分析に失敗しました')
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : '分析中にエラーが発生しました')
      setAnalysisStatus('error')
    }
  }

  const handleFileUploaded = () => {
    loadPdfFiles()
  }

  const handleFileSelected = (filename: string) => {
    setCurrentPdfFile(filename)
    loadPdfFiles()
  }

  const handleFileDeleted = () => {
    loadPdfFiles()
  }

  const handleLocationSearchStart = () => {
    setLocationSearching(true)
    setLocationSearchResult(null)
    setError(null)
  }

  const handleLocationSearchComplete = (result: any) => {
    setLocationSearching(false)
    setLocationSearchResult(result)
  }

  const handleLocationSearchError = (errorMsg: string) => {
    setLocationSearching(false)
    setError(errorMsg)
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>鉄筋図面分析システム</h1>
        <div className="header-controls">
          <button
            onClick={() => setShowPdfUploader(!showPdfUploader)}
            className="pdf-upload-toggle"
            disabled={analysisStatus === 'loading'}
          >
            {showPdfUploader ? '図面ファイル管理を閉じる' : '図面ファイル管理'}
          </button>
          <StatusIndicator status={apiStatus} />
        </div>
      </header>

      <main className="app-main">
        {showPdfUploader && (
          <div className="pdf-uploader-section">
            <PDFUploader
              files={pdfFiles}
              currentFile={currentPdfFile}
              onFileUploaded={handleFileUploaded}
              onFileSelected={handleFileSelected}
              onFileDeleted={handleFileDeleted}
              disabled={analysisStatus === 'loading'}
            />
          </div>
        )}
        
        <div className="control-panel">
          <div className="analysis-mode">
            <h2>分析モード</h2>
            <div className="mode-buttons">
              <button
                className={analysisMode === 'all' ? 'active' : ''}
                onClick={() => setAnalysisMode('all')}
                disabled={analysisStatus === 'loading'}
              >
                全鉄筋分析 (P1-P12)
              </button>
              <button
                className={analysisMode === 'selected' ? 'active' : ''}
                onClick={() => setAnalysisMode('selected')}
                disabled={analysisStatus === 'loading'}
              >
                標準鉄筋選択
              </button>
              <button
                className={analysisMode === 'custom' ? 'active' : ''}
                onClick={() => setAnalysisMode('custom')}
                disabled={analysisStatus === 'loading'}
              >
                カスタム鉄筋入力
              </button>
              <button
                className={showLocationSearch ? 'active location-search-button' : 'location-search-button'}
                onClick={() => setShowLocationSearch(!showLocationSearch)}
                disabled={analysisStatus === 'loading'}
              >
                🔍 {showLocationSearch ? '記載箇所調査を閉じる' : '記載箇所調査'}
              </button>
            </div>
          </div>

          {analysisMode === 'selected' && (
            <PartSelector
              partSelection={partSelection}
              onPartSelectionChange={setPartSelection}
              disabled={analysisStatus === 'loading'}
            />
          )}

          {analysisMode === 'custom' && (
            <CustomPartInput
              customParts={customParts}
              onCustomPartsChange={setCustomParts}
              disabled={analysisStatus === 'loading'}
            />
          )}

          {showLocationSearch && (
            <LocationSearch
              disabled={analysisStatus === 'loading' || locationSearching}
              onSearchStart={handleLocationSearchStart}
              onSearchComplete={handleLocationSearchComplete}
              onSearchError={handleLocationSearchError}
            />
          )}

          <div className="action-buttons">
            
            {analysisMode === 'all' ? (
              <button
                className="analyze-button"
                onClick={handleAnalyzeAll}
                disabled={analysisStatus === 'loading' || apiStatus !== 'online'}
              >
                {analysisStatus === 'loading' ? '分析中...' : '全鉄筋を分析'}
              </button>
            ) : (
              <button
                className="analyze-button"
                onClick={handleAnalyzeSelected}
                disabled={analysisStatus === 'loading' || apiStatus !== 'online'}
              >
                {analysisStatus === 'loading' ? '分析中...' : '選択鉄筋を分析'}
              </button>
            )}
          </div>

          {error && (
            <div className="error-message">
              <strong>エラー:</strong> {error}
            </div>
          )}

          <div style={{ marginTop: '1rem', padding: '1rem', background: '#f8f9fa', borderRadius: '4px', fontSize: '0.8rem' }}>
            <strong>現在の図面ファイル:</strong><br />
            {currentPdfFile ? (
              <span style={{ color: '#28a745', fontWeight: 'bold' }}>
                {currentPdfFile.includes('/') ? currentPdfFile.split('/').pop() : currentPdfFile}
              </span>
            ) : (
              <span style={{ color: '#dc3545' }}>ファイルが選択されていません</span>
            )}
            
            {(analysisMode === 'selected' || analysisMode === 'custom') && (
              <>
                <br /><br />
                <strong>選択状況:</strong><br />
                標準鉄筋: {Object.values(partSelection).filter(Boolean).length}個<br />
                カスタム鉄筋: {customParts.length}個<br />
                合計: {Object.values(partSelection).filter(Boolean).length + customParts.length}個
              </>
            )}
          </div>
        </div>

        <AnalysisResults
          results={results}
          status={analysisStatus}
          locationSearchResult={locationSearchResult}
          locationSearching={locationSearching}
        />
      </main>
    </div>
  )
}

export default App
