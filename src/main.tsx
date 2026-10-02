import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <div data-astryx-theme="neutral" style={{ minHeight: '100dvh' }}>
      <App />
    </div>
  </React.StrictMode>,
)
