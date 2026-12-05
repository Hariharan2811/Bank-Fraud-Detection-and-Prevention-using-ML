import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import './AdminHome.css'

const RISK_COLOR = (score) => {
  if (score === 0)  return { background: '#d1fae5', color: '#065f46' }
  if (score <= 10)  return { background: '#fef9c3', color: '#854d0e' }
  if (score <= 20)  return { background: '#ffedd5', color: '#9a3412' }
  return              { background: '#fee2e2', color: '#991b1b' }
}

export default function AdminHome() {
  const { user, customers, addCustomer, updateCustomer, deleteCustomer, logout } = useAuth()
  const navigate = useNavigate()

  const EMPTY_FORM = { name:'', email:'', password:'', balance:10000, phone:'', address:'' }

  const [showModal,  setShowModal]  = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [form,       setForm]       = useState(EMPTY_FORM)
  const [msg,        setMsg]        = useState(null)
  const [search,     setSearch]     = useState('')
  const [loading,    setLoading]    = useState(false)

  const openAdd  = () => { setForm(EMPTY_FORM); setEditTarget(null); setShowModal(true) }
  const openEdit = (c) => {
    setForm({
      name:     c.name,
      email:    c.email,
      password: c.password,
      balance:  c.balance,
      phone:    c.phone    || '',
      address:  c.address  || '',
    })
    setEditTarget(c.id)
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    if (editTarget) {
      await updateCustomer(editTarget, form)
      setMsg({ type:'success', text:'Customer updated successfully' })
    } else {
      await addCustomer(form)
      setMsg({ type:'success', text:'Customer created successfully' })
    }
    setLoading(false)
    setShowModal(false)
    setTimeout(() => setMsg(null), 3000)
  }

  const handleDelete = async (id, name) => {
    if (window.confirm(`Delete customer ${name}?`)) {
      await deleteCustomer(id)
      setMsg({ type:'success', text:'Customer deleted' })
      setTimeout(() => setMsg(null), 3000)
    }
  }

  const setField = (key, value) =>
    setForm(prev => ({ ...prev, [key]: key === 'balance' ? +value : value }))

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="admin-page">
      <nav className="admin-nav">
        <div className="nav-brand">🏦 SecureBank <span>Admin Panel</span></div>
        <div className="nav-right">
          <span>👤 {user.name}</span>
          <button onClick={() => { logout(); navigate('/login') }}>Logout</button>
        </div>
      </nav>

      <div className="admin-content">
        <div className="admin-header">
          <div>
            <h2>Customer Management</h2>
            <p>Total customers: {customers.length}</p>
          </div>
          <button className="btn-primary" onClick={openAdd}>+ Add Customer</button>
        </div>

        {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

        <div className="stats-row">
          {[
            { label:'Total Customers', value: customers.length, icon:'👥' },
            { label:'Total Balance',   value:'₹' + customers.reduce((a,c) => a + (c.balance||0), 0).toLocaleString(), icon:'💰' },
            { label:'Active Accounts', value: customers.length, icon:'✅' },
          ].map((s,i) => (
            <div className="stat-card" key={i}>
              <span className="stat-icon">{s.icon}</span>
              <div>
                <div className="stat-value">{s.value}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="table-section">
          <div className="table-top">
            <input
              className="search-input"
              placeholder="Search by name or email..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <table className="customer-table">
            <thead>
              <tr>
                <th>ID</th><th>Name</th><th>Email</th>
                <th>Phone</th><th>Balance</th>
                <th>Risk Score</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => {
                const score = c.credit_risk_score ?? 0
                const style = RISK_COLOR(score)
                return (
                  <tr key={c.id}>
                    <td><span className="id-badge">{c.id}</span></td>
                    <td>{c.name}</td>
                    <td>{c.email}</td>
                    <td>{c.phone || <span style={{color:'#aaa'}}>—</span>}</td>
                    <td>₹{(c.balance||0).toLocaleString()}</td>
                    <td>
                      <span style={{
                        ...style,
                        padding:'2px 10px',
                        borderRadius:'99px',
                        fontWeight:600,
                        fontSize:'13px'
                      }}>
                        {score}
                      </span>
                    </td>
                    <td>
                      <button className="btn-edit"   onClick={() => openEdit(c)}>Edit</button>
                      <button className="btn-delete" onClick={() => handleDelete(c.id, c.name)}>Delete</button>
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={7} style={{textAlign:'center',color:'#999',padding:'24px'}}>No customers found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editTarget ? 'Edit Customer' : 'Add New Customer'}</h3>
              <button onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-form">
              {[
                { label:'Full Name',   key:'name',     type:'text',     placeholder:'John Doe',          required:true  },
                { label:'Email',       key:'email',    type:'email',    placeholder:'john@example.com',  required:true  },
                { label:'Password',    key:'password', type:'password', placeholder:'Password',          required:true  },
                { label:'Balance (₹)', key:'balance',  type:'number',   placeholder:'10000',             required:true  },
                { label:'Phone',       key:'phone',    type:'tel',      placeholder:'+91 9876543210',    required:false },
                { label:'Address',     key:'address',  type:'text',     placeholder:'123 Street, City',  required:false },
              ].map(f => (
                <div className="form-group" key={f.key}>
                  <label>
                    {f.label}
                    {!f.required && <span style={{color:'#aaa',fontWeight:400,fontSize:'12px'}}> (optional)</span>}
                  </label>
                  <input
                    type={f.type}
                    placeholder={f.placeholder}
                    value={form[f.key]}
                    onChange={e => setField(f.key, e.target.value)}
                    required={f.required}
                  />
                </div>
              ))}

              {/* Live risk preview */}
              <div style={{
                background: RISK_COLOR(
                  (() => {
                    let s = 0
                    const email = form.email.toLowerCase()
                    const first = form.name.split(' ')[0].toLowerCase()
                    const free  = ['yahoo.com','hotmail.com','outlook.com','protonmail.com','icloud.com']
                    const dom   = email.split('@')[1] || ''
                    if (first && !email.includes(first)) s += 10
                    if (free.includes(dom)) s += 10
                    if (!form.phone.trim())   s += 10
                    if (!form.address.trim()) s += 10
                    return s
                  })()
                ).background,
                borderRadius:'8px', padding:'10px 14px',
                marginBottom:'8px', fontSize:'13px'
              }}>
                <strong>Credit Risk Preview: </strong>
                {(() => {
                  let s = 0; const reasons = []
                  const email = form.email.toLowerCase()
                  const first = form.name.split(' ')[0].toLowerCase()
                  const free  = ['yahoo.com','hotmail.com','outlook.com','protonmail.com','icloud.com']
                  const dom   = email.split('@')[1] || ''
                  if (first && !email.includes(first)) { s+=10; reasons.push('name not in email') }
                  if (free.includes(dom))               { s+=10; reasons.push('free email')        }
                  if (!form.phone.trim())               { s+=10; reasons.push('no phone')          }
                  if (!form.address.trim())             { s+=10; reasons.push('no address')        }
                  return `Score ${s}${reasons.length ? ' (' + reasons.join(', ') + ')' : ' ✅ Low risk'}`
                })()}
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-cancel" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? 'Saving...' : editTarget ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}