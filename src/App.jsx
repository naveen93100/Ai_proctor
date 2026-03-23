import { useState } from 'react'
import './App.css'
import { BrowserRouter as Router,Routes,Route } from 'react-router-dom'
import AiProctor from './Pages/aiProctor/aiProctor.jsx'
import SystemChecker from './Pages/systemCheck/systemChecker.jsx'
import FaceCapture from './Pages/faceCapture/faceCapture.jsx'
import Integrator from './Pages/integrator/integrator.jsx'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <Router>
        <Routes>
          <Route path="/" element={<SystemChecker/>} />
          <Route path="/face-capture" element={<FaceCapture/>} />
          <Route path="/test-panel" element={<AiProctor/>} />
        </Routes>
      </Router>
    </>
  )
}

export default App
