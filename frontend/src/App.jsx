import React from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import CompareDrawer from './components/CompareDrawer'

import Home from './pages/Home'
import Explore from './pages/Explore'
import UniversityDetail from './pages/UniversityDetail'
import Assistant from './pages/Assistant'
import Recommendations from './pages/Recommendations'
import Compare from './pages/Compare'
import MapPage from './pages/MapPage'
import Scholarships from './pages/Scholarships'
import Dashboard from './pages/Dashboard'
import Applications from './pages/Applications'

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/universities/:id" element={<UniversityDetail />} />
              <Route path="/assistant" element={<Assistant />} />
              <Route path="/recommendations" element={<Recommendations />} />
              <Route path="/compare" element={<Compare />} />
              <Route path="/map" element={<MapPage />} />
              <Route path="/scholarships" element={<Scholarships />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/applications" element={<Applications />} />
            </Routes>
          </main>
          <Footer />
          <CompareDrawer />
        </div>
      </BrowserRouter>
    </AppProvider>
  )
}
