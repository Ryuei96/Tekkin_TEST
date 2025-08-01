import { useState, useRef } from 'react'

interface PDFFile {
  filename: string
  display_name: string
  size: number
  upload_time: string
  is_default: boolean
}

interface PDFUploaderProps {
  files: PDFFile[]
  currentFile: string | null
  onFileUploaded: () => void
  onFileSelected: (filename: string) => void
  onFileDeleted: () => void
  disabled?: boolean
}

const PDFUploader = ({
  files,
  currentFile,
  onFileUploaded,
  onFileSelected,
  onFileDeleted,
  disabled = false
}: PDFUploaderProps) => {
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // ファイル形式チェック
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('図面ファイル（PDF）のみアップロード可能です')
      return
    }

    // ファイルサイズチェック（50MB）
    if (file.size > 50 * 1024 * 1024) {
      setUploadError('ファイルサイズは50MB以下にしてください')
      return
    }

    setUploading(true)
    setUploadError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/upload-pdf', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'アップロードに失敗しました')
      }

      const result = await response.json()
      console.log('アップロード成功:', result)

      // ファイル入力をリセット
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      onFileUploaded()
    } catch (error) {
      console.error('アップロードエラー:', error)
      setUploadError(error instanceof Error ? error.message : 'アップロードに失敗しました')
    } finally {
      setUploading(false)
    }
  }

  const handleFileSelect = async (filename: string) => {
    if (disabled) return

    try {
      const response = await fetch('/api/select-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ filename })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'ファイル選択に失敗しました')
      }

      onFileSelected(filename)
    } catch (error) {
      console.error('ファイル選択エラー:', error)
      setUploadError(error instanceof Error ? error.message : 'ファイル選択に失敗しました')
    }
  }

  const handleFileDelete = async (filename: string) => {
    if (disabled || !confirm(`ファイル '${filename}' を削除しますか？`)) return

    try {
      const response = await fetch(`/api/pdf-files/${filename}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'ファイル削除に失敗しました')
      }

      onFileDeleted()
    } catch (error) {
      console.error('ファイル削除エラー:', error)
      setUploadError(error instanceof Error ? error.message : 'ファイル削除に失敗しました')
    }
  }

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatDate = (isoString: string): string => {
    return new Date(isoString).toLocaleString('ja-JP')
  }

  return (
    <div className="pdf-uploader">
      <div className="uploader-header">
        <h3>鉄筋図面ファイル管理</h3>
        <div className="upload-controls">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            onChange={handleFileUpload}
            disabled={disabled || uploading}
            className="file-input"
            id="pdf-upload"
          />
          <label
            htmlFor="pdf-upload"
            className={`upload-button ${disabled || uploading ? 'disabled' : ''}`}
          >
            {uploading ? 'アップロード中...' : '図面をアップロード'}
          </label>
        </div>
      </div>

      {uploadError && (
        <div className="upload-error">
          <strong>エラー:</strong> {uploadError}
        </div>
      )}

      <div className="files-list">
        <h4>利用可能な図面ファイル:</h4>
        {files.length === 0 ? (
          <p className="no-files">図面ファイルがありません</p>
        ) : (
          <div className="files-grid">
            {files.map((file) => (
              <div
                key={file.filename}
                className={`file-item ${currentFile === file.filename || (currentFile === file.filename) ? 'selected' : ''}`}
              >
                <div className="file-info">
                  <div className="file-name">
                    {file.display_name}
                    {file.is_default && <span className="default-badge">デフォルト</span>}
                  </div>
                  <div className="file-details">
                    <span className="file-size">{formatFileSize(file.size)}</span>
                    <span className="file-date">{formatDate(file.upload_time)}</span>
                  </div>
                </div>
                <div className="file-actions">
                  <button
                    onClick={() => handleFileSelect(file.filename)}
                    disabled={disabled || currentFile === file.filename}
                    className="select-button"
                  >
                    {currentFile === file.filename ? '選択中' : '選択'}
                  </button>
                  {!file.is_default && (
                    <button
                      onClick={() => handleFileDelete(file.filename)}
                      disabled={disabled}
                      className="delete-button"
                    >
                      削除
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default PDFUploader