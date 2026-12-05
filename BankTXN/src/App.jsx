import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Login       from './pages/Login'
import AdminHome   from './pages/AdminHome'
import CustomerHome from './pages/CustomerHome'
import Transaction from './pages/Transaction'
import './App.css'

function ProtectedRoute({ children, allowedRole }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/home'} replace />
  }
  return children
}

export default function App() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={
        user
          ? <Navigate to={user.role === 'admin' ? '/admin' : '/home'} replace />
          : <Login />
      } />
      <Route path="/admin" element={
        <ProtectedRoute allowedRole="admin">
          <AdminHome />
        </ProtectedRoute>
      } />
      <Route path="/home" element={
        <ProtectedRoute allowedRole="customer">
          <CustomerHome />
        </ProtectedRoute>
      } />
      <Route path="/transaction" element={
        <ProtectedRoute allowedRole="customer">
          <Transaction />
        </ProtectedRoute>
      } />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}