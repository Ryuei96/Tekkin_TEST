interface StatusIndicatorProps {
  status: 'checking' | 'online' | 'offline'
}

const StatusIndicator = ({ status }: StatusIndicatorProps) => {
  const getStatusText = () => {
    switch (status) {
      case 'checking':
        return 'API接続確認中...'
      case 'online':
        return 'API接続正常'
      case 'offline':
        return 'API接続エラー'
      default:
        return '不明'
    }
  }

  return (
    <div className={`status-indicator ${status}`}>
      <div className={`status-dot ${status}`}></div>
      <span className="status-text">{getStatusText()}</span>
    </div>
  )
}

export default StatusIndicator