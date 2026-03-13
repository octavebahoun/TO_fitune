import { useState, useRef, useEffect } from 'react'
import { RefreshCw, Maximize2, Code2, Eye } from 'lucide-react'
import './Preview.css'

const REACT_TEMPLATE = (code) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://unpkg.com/react@18/umd/react.development.js"><\/script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"><\/script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"><\/script>
  <script src="https://unpkg.com/framer-motion@10/dist/framer-motion.js"><\/script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"><\/script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"><\/script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #0a0a0a; color: #e8e8e8; font-family: 'DM Sans', system-ui; }
  </style>
</head>
<body>
  <div id="root"></div>
  <script type="text/babel">
    ${code}
    const rootEl = document.getElementById('root');
    if (typeof App !== 'undefined') {
      ReactDOM.createRoot(rootEl).render(React.createElement(App));
    }
  <\/script>
</body>
</html>`

const HTML_TEMPLATE = (code) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://unpkg.com/gsap@3.12.5/dist/gsap.min.js"><\/script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"><\/script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #0a0a0a; color: #e8e8e8; font-family: system-ui; }
  </style>
</head>
<body>
  ${code}
</body>
</html>`

function buildPreviewHtml(code, language) {
  if (!code) return ''
  const lang = (language || '').toLowerCase()
  if (lang === 'react' || lang === 'jsx') return REACT_TEMPLATE(code)
  if (lang === 'html') return HTML_TEMPLATE(code)
  if (lang === 'css') return HTML_TEMPLATE(`<style>${code}</style><div class="preview-target">CSS Preview</div>`)
  if (lang === 'js' || lang === 'javascript') return HTML_TEMPLATE(`<canvas id="c"></canvas><script>${code}<\/script>`)
  // Autodetect
  if (code.includes('ReactDOM') || code.includes('useState') || code.includes('function App')) return REACT_TEMPLATE(code)
  if (code.trim().startsWith('<') || code.includes('<html')) return HTML_TEMPLATE(code)
  return REACT_TEMPLATE(code)
}

export default function Preview({ code, language, modelName }) {
  const [view, setView] = useState('preview')
  const [fullscreen, setFullscreen] = useState(false)
  const iframeRef = useRef(null)
  const [key, setKey] = useState(0)

  const html = buildPreviewHtml(code, language)

  useEffect(() => {
    setKey(k => k + 1)
  }, [code])

  const refresh = () => setKey(k => k + 1)

  return (
    <div className={`preview-wrap ${fullscreen ? 'fullscreen' : ''}`}>
      <div className="preview-toolbar">
        <span className="preview-model">{modelName}</span>
        <div className="preview-toolbar-actions">
          <button
            className={`btn btn-icon btn-sm ${view === 'preview' ? 'active' : ''}`}
            onClick={() => setView('preview')}
            title="Preview"
          >
            <Eye size={12} />
          </button>
          <button
            className={`btn btn-icon btn-sm ${view === 'code' ? 'active' : ''}`}
            onClick={() => setView('code')}
            title="Code"
          >
            <Code2 size={12} />
          </button>
          <button className="btn btn-icon btn-sm" onClick={refresh} title="Rafraîchir">
            <RefreshCw size={12} />
          </button>
          <button
            className="btn btn-icon btn-sm"
            onClick={() => setFullscreen(f => !f)}
            title="Plein écran"
          >
            <Maximize2 size={12} />
          </button>
        </div>
      </div>

      <div className="preview-body">
        {view === 'preview' ? (
          <iframe
            key={key}
            ref={iframeRef}
            className="preview-iframe"
            srcDoc={html}
            sandbox="allow-scripts allow-same-origin"
            title={`Preview - ${modelName}`}
          />
        ) : (
          <pre className="preview-code">{code || '// Aucun code généré'}</pre>
        )}
      </div>

      {fullscreen && (
        <div className="preview-overlay" onClick={() => setFullscreen(false)} />
      )}
    </div>
  )
}
