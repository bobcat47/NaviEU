import { Routes, Route } from 'react-router'
import Layout from './components/Layout'
import Home from './pages/Home'
import Map from './pages/Map'
import Explore from './pages/Explore'
import Features from './pages/Features'
import Technology from './pages/Technology'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout><Home /></Layout>} />
      <Route path="/map" element={<Layout showFooter={false}><Map /></Layout>} />
      <Route path="/explore" element={<Layout showFooter={false}><Explore /></Layout>} />
      <Route path="/features" element={<Layout><Features /></Layout>} />
      <Route path="/technology" element={<Layout><Technology /></Layout>} />
    </Routes>
  )
}
