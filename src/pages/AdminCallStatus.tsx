//@ts-nocheck
import React, { useEffect, useState, useMemo } from 'react'
import toast, { Toaster } from 'react-hot-toast'
import { API_URL } from '../main'
import LiveCallsTable from '../components/LiveCallsTable'
import { io } from 'socket.io-client'
import { useNavigate, useParams } from 'react-router-dom'

import {
    Plus,
    User,
    Mail,
    Phone,
    Lock,
    Edit2,
    Trash2,
    X,
    Check,
    Search,
    ChevronLeft,
    ChevronRight,
    UserCheck,
    Eye,
    UserPen,
    Globe,
    ArrowLeft,
  } from 'lucide-react'
  import {
    useReactTable,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    flexRender,
    createColumnHelper,
    type SortingState,
  } from '@tanstack/react-table'
import api from '../api'
import { useAuth } from '../context/AuthContext'

interface LiveCall {
    conferenceName: string
    agentName?: string
    agentId?: number
    customerNumber: string
    direction: "inbound" | "outbound"
    startedAt: string
    duration: number // seconds
    isTransfer: boolean
  }
  interface LiveStats {
    readyAgents: number
    pausedAgents: number
    onCallAgents: number
    queueCalls: number
  }
  
  interface Agent {
    id: number
    name: string
    email: string
    phoneNumber: string
    status: 'AVAILABLE' | 'BUSY' | 'OFFLINE'
    // Assuming privileges are added to the backend response; extend as needed
    privileges?: {
      transcription: boolean
      transfer: boolean
      recording: boolean
      loginIp: boolean
      loginIpAddress?: string
      mms: boolean
      twoFA: boolean
      endCallPop: boolean
      emailPrivilege: boolean
      additionalEmail?: string
    }
  }
  
  const columnHelper = createColumnHelper<Agent>()

export default function AdminCallStatus() {
    const {id} = useParams();
    const [liveCalls, setLiveCalls] = useState<LiveCall[]>([])
    const [listeningCall, setListeningCall] = useState<LiveCall | null>(null);
    const navigate = useNavigate();
    const { user: currentUser } = useAuth()
    const [agents, setAgents] = useState<Agent[]>([])
    const [loading, setLoading] = useState(true)
    const [globalFilter, setGlobalFilter] = useState('')
    const [sorting, setSorting] = useState<SortingState>([])
  
    // Modal
    const [showModal, setShowModal] = useState(false)
    const [isEditMode, setIsEditMode] = useState(false)
    const [editingAgent, setEditingAgent] = useState<Agent | null>(null)
  
    // Form
    const [form, setForm] = useState({
      name: '',
      email: '',
      password: '',
      phoneNumber: '',
      privileges: {
        transcription: false,
        transfer: false,
        recording: false,
        loginIp: false,
        loginIpAddress: '',
        mms: false,
        twoFA: false,
        endCallPop: false,
        emailPrivilege: false,
        additionalEmail: '',
        targetEnable:false,
        targetValue:''
      },
    })

    useEffect(() => {
        if (id !== "oncall") return;
      
        const socket = io(API_URL, {
          transports: ["websocket"],
        });
      
        socket.on("admin-call-started", ({ call }) => {
          setLiveCalls(prev => {
            const exists = prev.some(
              c => c.conferenceName === call.conferenceName
            );
            return exists ? prev : [...prev, call];
          });
        });
      
        socket.on("admin-call-ended", ({ conferenceName }) => {
          setLiveCalls(prev =>
            prev.filter(c => c.conferenceName !== conferenceName)
          );
        });
      
        return () => {
          socket.disconnect();
        };
      }, [id]);
      
      useEffect(() => {
        const interval = setInterval(() => {
          setLiveCalls(prev =>
            prev.map(call => ({
              ...call,
              duration: call.duration + 1,
            }))
          );

        }, 1000);
      
        return () => clearInterval(interval);
      }, []);
      const fetchLiveCalls = async () => {
        try {
          const res = await api.get("/voice/admin/live-calls");
          setLiveCalls(res.data.data || []);
        } catch (err) {
          console.error("Failed to fetch live calls");
        }
      };
      useEffect(() => {
        if (id === "oncall") {
          fetchLiveCalls();
        }
        
      }, [id]);
      useEffect(() => {
        fetchAgents()
      }, [])

     
    
      const fetchAgents = async () => {
        try {
          const res = await api.get('/auth/all')
          if(id == 'ready'){
                const filter = res.data.filter((item:any)=>item.status === 'AVAILABLE');
                setAgents(filter || [])
          }else{
            const filter = res.data.filter((item:any)=>item.status === 'PAUSED');
            setAgents(filter || [])
          }
        } catch {
          toast.error('Failed to load agents')
        } finally {
          setLoading(false)
        }
      }
    
   
    
      const openAddModal = () => {
        setIsEditMode(false)
        setEditingAgent(null)
        setForm({ 
          name: '', 
          email: '', 
          password: '', 
          phoneNumber: '',
          privileges: {
            transcription: false,
            transfer: false,
            recording: false,
            loginIp: false,
            loginIpAddress: '',
            mms: false,
            twoFA: false,
            endCallPop: false,
            emailPrivilege: false,
            additionalEmail: '',
            targetEnable:false,
            targetValue:''
          },
        })
        setShowModal(true)
      }
    
      const openEditModal = (agent: Agent) => {
        setIsEditMode(true)
        setEditingAgent(agent)
        setForm({
          name: agent.name,
          email: agent.email,
          password: '',
          phoneNumber: agent.phoneNumber || '',
          privileges: agent.agentPrivilege || {
            transcription: false,
            transfer: false,
            recording: false,
            loginIp: false,
            loginIpAddress: '',
            mms: false,
            twoFA: false,
            endCallPop: false,
            emailPrivilege: false,
            additionalEmail: '',
            targetEnable:false,
            targetValue:''
          },
        })
        setShowModal(true)
      }
    
      const handlePrivilegeChange = (privilege: keyof typeof form.privileges) => {
        setForm(prev => ({
          ...prev,
          privileges: {
            ...prev.privileges,
            [privilege]: !prev.privileges[privilege],
          },
        }))
      }
    
      const handleInputChange = (field: string, value: string) => {
        setForm(prev => ({
          ...prev,
          privileges: {
            ...prev.privileges,
            [field]: value,
          },
        }))
      }
    
      const selectAllPrivileges = () => {
        setForm(prev => ({
          ...prev,
          privileges: {
            transcription: true,
            transfer: true,
            recording: true,
            loginIp: true,
            loginIpAddress: prev.privileges.loginIpAddress,
            mms: true,
            twoFA: true,
            endCallPop: true,
            emailPrivilege: true,
            additionalEmail: prev.privileges.additionalEmail,
            targetEnable:true ,
            targetValue: prev.privileges.targetValue
    
          },
        }))
      }
    
      const validateEmail = (email: string) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        return re.test(email)
      }
    
      const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!form.name || !form.email || !form.phoneNumber || (!isEditMode && !form.password)) {
          toast.error('Please fill all required fields')
          return
        }
    
        const { privileges } = form
        if (privileges.loginIp && !privileges.loginIpAddress.trim()) {
          toast.error('Please provide Login IP Address if Login IP is enabled')
          return
        }
        if (privileges.emailPrivilege && !privileges.additionalEmail.trim()) {
          toast.error('Please provide Additional Email if Email privilege is enabled')
          return
        }
        if (privileges.emailPrivilege && !validateEmail(privileges.additionalEmail)) {
          toast.error('Please provide a valid Additional Email')
          return
        }
    
        try {
          const payload = {
            name: form.name,
            email: form.email,
            phoneNumber: form.phoneNumber,
            ...(form.password && { password: form.password }),
            privileges: form.privileges,
          }
    
          if (isEditMode && editingAgent) {
            await api.put(`/auth/update/${editingAgent.id}`, payload)
            toast.success('Agent updated successfully')
          } else {
            await api.post('/auth/register', payload)
            toast.success('Agent created successfully')
          }
          setShowModal(false)
          fetchAgents()
        } catch (err: any) {
          toast.error(err.response?.data?.message || 'Operation failed')
        }
      }
    
      const handleDelete = async (agent: Agent) => {
        if (!window.confirm(`Delete ${agent.name}? This cannot be undone.`)) return
        try {
          await api.delete(`/auth/delete/${agent.id}`)
          toast.success('Agent deleted')
          setAgents(prev => prev.filter(a => a.id !== agent.id))
        } catch {
          toast.error('Failed to delete agent')
        }
      }
    
      const getInitials = (name: string) =>
        name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    
      const columns = useMemo(
        () => [
          columnHelper.accessor('name', {
            header: 'Agent',
            cell: info => (
              <div className="flex items-center gap-4">
                {/* <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-xl"
                  style={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  }}
                >
                  {getInitials(info.getValue())}
                </div> */}
                <div>
                  <p className="font-bold text-xl text-gray-900">{info.getValue()}</p>
                  
                </div>
              </div>
            ),
          }),
          columnHelper.accessor('email', {
            header: 'Email',
            cell: info => (
              <div className="flex items-center gap-3">
                <Mail className="w-6 h-6 text-gray-400" />
                <span className="font-medium text-gray-700">{info.getValue()}</span>
              </div>
            ),
          }),
          columnHelper.accessor('phoneNumber', {
            header: 'Phone',
            cell: info => (
              <div className="flex items-center gap-3">
                <Phone className="w-6 h-6 text-gray-400" />
                <span className="font-medium text-gray-700">{info.getValue() || '—'}</span>
              </div>
            ),
          }),
          columnHelper.accessor('status', {
            header: 'Status',
            cell: info => {
              const status = info.getValue() || 'OFFLINE'
              return (
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full animate-pulse ${
                    status === 'AVAILABLE' ? 'bg-emerald-500' :
                    status === 'BUSY' ? 'bg-orange-500' : 'bg-gray-400'
                  }`} />
                  <span className={`px-4 py-2 rounded-2xl font-bold text-sm ${
                    status === 'AVAILABLE' ? 'bg-emerald-100 text-emerald-800' :
                    status === 'BUSY' ? 'bg-orange-100 text-orange-800' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {status}
                  </span>
                </div>
              )
            },
          }),
          columnHelper.display({
            id: 'actions',
            header: 'Actions',
            cell: info => (
              <div className="flex items-center gap-3">
                <button
              onClick={() => navigate(`/admin/agents/view/${info.row.original.id}`)}
              className="p-3 bg-green-50 hover:bg-green-100 rounded-2xl transition-all hover:scale-110"
            >
              <Eye className="w-5 h-5 text-gray-600" />
            </button>
                        <button
                  onClick={() => openEditModal(info.row.original)}
                  className="p-3 bg-blue-50 hover:bg-blue-100 rounded-2xl transition-all hover:scale-110"
                >
                  <Edit2 className="w-5 h-5 text-blue-600" />
                </button>
                <button
                  onClick={() => handleDelete(info.row.original)}
                  className="p-3 bg-red-50 hover:bg-red-100 rounded-2xl transition-all hover:scale-110"
                >
                  <Trash2 className="w-5 h-5 text-red-600" />
                </button>
              </div>
            ),
          }),
        ],
        []
      )
    
      const table = useReactTable({
        data: agents,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        state: { globalFilter, sorting },
        onGlobalFilterChange: setGlobalFilter,
        onSortingChange: setSorting,
      })
      if(id == 'ready' || id == 'paused'){
        return (
            <div className="ringnex-page">
              {/* Header */}
              <div className="ringnex-page-header">
              <div className='flex gap-3'>
            <button onClick={()=>window.history.back()}>
                    <ArrowLeft color="black"/>
                    </button>
                    <div>

                    <h1 className="ringnex-title">Team Agents</h1>
                  <p className="text-gray-600 text-lg mt-1">Manage your call center team members</p>
                    </div>
            </div>
          

                <button
                  onClick={openAddModal}
                  className="ringnex-btn-primary text-lg px-8 py-3 flex items-center gap-4 shadow-xl hover:shadow-2xl transition-all hover:scale-105"
                >
                  <Plus className="w-7 h-7" />
                  Add New Agent
                </button>
              </div>
        
              {/* Table Card */}
              <div className="ringnex-card overflow-hidden shadow-xl">
                {/* Search Bar */}
                <div className="p-6 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200 p-3 " >
                  <div className="flex items-center justify-between">
                    <div className="relative w-96 ">
                      <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-gray-500" />
                      <input
                        type="text"
                        value={globalFilter ?? ''}
                        onChange={e => setGlobalFilter(e.target.value)}
                        placeholder="Search agents by name, email, or phone..."
                        className="ringnex-input pl-14 pr-6 py-3 text-lg w-full rounded-2xl shadow-inner"
                      />
                    </div>
                    <span className="text-gray-600 font-medium">
                      {agents.length} Active Agent{agents.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
        
                {/* Loading / Empty / Table */}
                {loading ? (
                  <div className="p-24 text-center">
                    <div className="inline-block animate-spin w-16 h-16 border-4 border-orange-500 border-t-transparent rounded-full" />
                    <p className="text-gray-500 mt-6 text-xl">Loading agents...</p>
                  </div>
                ) : agents.length === 0 ? (
                  <div className="ringnex-empty-state">
                    <User className="ringnex-empty-icon w-20 h-20 text-gray-300" />
                    <h3 className="text-2xl font-bold text-gray-700 mt-8">No agents found</h3>
                    <p className="text-gray-500 mt-3 text-lg">Get started by adding your first agent</p>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto p-3">
                      <table className="w-full">
                        <thead>
                          {table.getHeaderGroups().map(headerGroup => (
                            <tr key={headerGroup.id} className="border-b-2 border-gray-200 bg-gray-50">
                              {headerGroup.headers.map(header => (
                                <th
                                  key={header.id}
                                  className="text-left py-6 px-8 font-bold text-gray-700 uppercase tracking-wider text-sm cursor-pointer hover:bg-gray-100 transition"
                                  onClick={header.column.getToggleSortingHandler()}
                                >
                                  {flexRender(header.column.columnDef.header, header.getContext())}
                                </th>
                              ))}
                            </tr>
                          ))}
                        </thead>
                        <tbody>
                          {table.getRowModel().rows.map(row => (
                            <tr key={row.id} className="border-b border-gray-100 hover:bg-gray-50/50 transition-all duration-200">
                              {row.getVisibleCells().map(cell => (
                                <td key={cell.id} className="py-8 px-8">
                                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
        
                    {/* Pagination */}
                    <div className="flex items-center justify-between p-2 bg-gray-50 border-t border-gray-200 ">
                      <div className="text-gray-600">
                        Showing {table.getState().pagination.pageIndex * 10 + 1}–{Math.min((table.getState().pagination.pageIndex + 1) * 10, agents.length)} of {agents.length}
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => table.previousPage()}
                          disabled={!table.getCanPreviousPage()}
                          className="p-3 rounded-xl bg-white shadow hover:shadow-md disabled:opacity-50 transition"
                        >
                          <ChevronLeft className="w-6 h-6" />
                        </button>
                        <span className="font-bold text-lg px-4">
                          {table.getState().pagination.pageIndex + 1}
                        </span>
                        <button
                          onClick={() => table.nextPage()}
                          disabled={!table.getCanNextPage()}
                          className="p-3 rounded-xl bg-white shadow hover:shadow-md disabled:opacity-50 transition"
                        >
                          <ChevronRight className="w-6 h-6" />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
        
              {/* BEAUTIFUL ADD/EDIT MODAL */}
                 {/* BEAUTIFUL ADD/EDIT MODAL - NOW SCROLLABLE */}
                 {showModal && (
                <div className="ringnex-modal-backdrop" onClick={() => setShowModal(false)}>
                  <div 
                    className="ringnex-modal max-w-4xl max-h-screen flex flex-col"
                    onClick={e => e.stopPropagation()}
                  >
                    {/* Fixed Header */}
                    <div className="ringnex-modal-header flex-shrink-0">
                      <h2 className="ringnex-modal-title text-3xl font-bold">
                        {isEditMode ? 'Edit Agent' : 'Add New Agent'}
                      </h2>
                      <button onClick={() => setShowModal(false)} className="ringnex-close-btn">
                        <X className="w-8 h-8" />
                      </button>
                    </div>
        
                    {/* Scrollable Body */}
                    <div className="flex-1 overflow-y-auto px-3 py-3">
                      <form onSubmit={handleSubmit} className="space-y-10">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          {/* Full Name */}
                          <div className="input-wrapper">
                            <User className="input-icon" />
                            <input
                              type="text"
                              value={form.name}
                              onChange={e => setForm({ ...form, name: e.target.value })}
                              placeholder=" "
                              required
                            />
                            <label>Full Name</label>
                          </div>
        
                          {/* Email */}
                          <div className="input-wrapper">
                            <Mail className="input-icon" />
                            <input
                              type="email"
                              value={form.email}
                              onChange={e => setForm({ ...form, email: e.target.value })}
                              placeholder=" "
                              required
                            />
                            <label>Email</label>
                          </div>
        
                          {/* Password */}
                          <div className="input-wrapper">
                            <Lock className="input-icon" />
                            <input
                              type="password"
                              value={form.password}
                              onChange={e => setForm({ ...form, password: e.target.value })}
                              placeholder=" "
                              required={!isEditMode}
                            />
                            <label>{isEditMode ? 'New Password (optional)' : 'Password'}</label>
                          </div>
        
                          {/* Phone Number */}
                          <div className="input-wrapper">
                            <Phone className="input-icon" />
                            <input
                              type="tel"
                              value={form.phoneNumber}
                              onChange={e => setForm({ ...form, phoneNumber: e.target.value })}
                              placeholder=" "
                              required
                            />
                            <label>Phone Number</label>
                          </div>
                        </div>
        
                        {/* Privileges Section */}
                        <div className="space-y-6">
                          <div className="flex items-center justify-between">
                            <h3 className="text-2xl font-bold text-gray-800 mt-3 mb-3">Privileges</h3>
                            <button
                              type="button"
                              onClick={selectAllPrivileges}
                              className="ringnex-btn-secondary px-6 py-2 text-md font-medium rounded-xl"
                            >
                              Select All
                            </button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl cursor-pointer hover:bg-gray-100 transition">
                              <input
                                type="checkbox"
                                checked={form.privileges.transcription}
                                onChange={() => handlePrivilegeChange('transcription')}
                                className="ringnex-checkbox w-5 h-5 accent-blue-600"
                              />
                              <span className="text-lg text-gray-700">Transcription</span>
                            </label>
                            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl cursor-pointer hover:bg-gray-100 transition">
                              <input
                                type="checkbox"
                                checked={form.privileges.transfer}
                                onChange={() => handlePrivilegeChange('transfer')}
                                className="ringnex-checkbox w-5 h-5 accent-blue-600"
                              />
                              <span className="text-lg text-gray-700">Transfer</span>
                            </label>
                            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl cursor-pointer hover:bg-gray-100 transition">
                              <input
                                type="checkbox"
                                checked={form.privileges.recording}
                                onChange={() => handlePrivilegeChange('recording')}
                                className="ringnex-checkbox w-5 h-5 accent-blue-600"
                              />
                              <span className="text-lg text-gray-700">Recording</span>
                            </label>
                            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl cursor-pointer hover:bg-gray-100 transition">
                              <input
                                type="checkbox"
                                checked={form.privileges.loginIp}
                                onChange={() => handlePrivilegeChange('loginIp')}
                                className="ringnex-checkbox w-5 h-5 accent-blue-600"
                              />
                              <span className="text-lg text-gray-700">Login IP</span>
                            </label>
                            {form.privileges.loginIp && (
                              <div className="input-wrapper md:col-span-2">
                                <Globe className="input-icon" />
                                <input
                                  type="text"
                                  value={form.privileges.loginIpAddress}
                                  onChange={e => handleInputChange('loginIpAddress', e.target.value)}
                                  placeholder=" "
                                  required={form.privileges.loginIp}
                                />
                                <label>Login IP Address</label>
                              </div>
                            )}
                            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl cursor-pointer hover:bg-gray-100 transition">
                              <input
                                type="checkbox"
                                checked={form.privileges.mms}
                                onChange={() => handlePrivilegeChange('mms')}
                                className="ringnex-checkbox w-5 h-5 accent-blue-600"
                              />
                              <span className="text-lg text-gray-700">MMS</span>
                            </label>
                            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl cursor-pointer hover:bg-gray-100 transition">
                              <input
                                type="checkbox"
                                checked={form.privileges.twoFA}
                                onChange={() => handlePrivilegeChange('twoFA')}
                                className="ringnex-checkbox w-5 h-5 accent-blue-600"
                              />
                              <span className="text-lg text-gray-700">2FA</span>
                            </label>
                            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl cursor-pointer hover:bg-gray-100 transition">
                              <input
                                type="checkbox"
                                checked={form.privileges.endCallPop}
                                onChange={() => handlePrivilegeChange('endCallPop')}
                                className="ringnex-checkbox w-5 h-5 accent-blue-600"
                              />
                              <span className="text-lg text-gray-700">End Call Pop</span>
                            </label>
                            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl cursor-pointer hover:bg-gray-100 transition">
                              <input
                                type="checkbox"
                                checked={form.privileges.emailPrivilege}
                                onChange={() => handlePrivilegeChange('emailPrivilege')}
                                className="ringnex-checkbox w-5 h-5 accent-blue-600"
                              />
                              <span className="text-lg text-gray-700">Email</span>
                            </label>
                            {form.privileges.emailPrivilege && (
                              <div className="input-wrapper md:col-span-2">
                                <Mail className="input-icon" />
                                <input
                                  type="email"
                                  value={form.privileges.additionalEmail}
                                  onChange={e => handleInputChange('additionalEmail', e.target.value)}
                                  placeholder=" "
                                  required={form.privileges.emailPrivilege}
                                />
                                <label>Additional Email</label>
                              </div>
                            )}
                            <label className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl cursor-pointer hover:bg-gray-100 transition">
                              <input
                                type="checkbox"
                                checked={form.privileges.targetEnable}
                                onChange={() => handlePrivilegeChange('targetEnable')}
                                className="ringnex-checkbox w-5 h-5 accent-blue-600"
                              />
                              <span className="text-lg text-gray-700">Enable Target</span>
                            </label>
                            {form.privileges.targetEnable && (
                              <div className="input-wrapper md:col-span-2">
                                <Plus className="input-icon" />
                                <input
                                  type="text"
                                  value={form.privileges.targetValue}
                                  onChange={e => handleInputChange('targetValue', e.target.value)}
                                  placeholder=" "
                                  required={form.privileges.emailPrivilege}
                                />
                                <label>Enter the target value</label>
                              </div>
                            )}
                          </div>
                        </div>
        
                        {/* Hidden submit button to allow Enter key submission */}
                        <button type="submit" className="hidden" />
                      </form>
                    </div>
        
                    {/* Fixed Footer with Buttons */}
                    <div className="flex-shrink-0 px-3 py-3 bg-gray-50/80 backdrop-blur border-t border-gray-200">
                      <div className="flex gap-6">
                        <button
                          type="button"
                          onClick={() => setShowModal(false)}
                          className="ringnex-btn-secondary flex-1 py-3 text-xl font-bold rounded-2xl"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          onClick={handleSubmit}
                          className="ringnex-btn-primary flex-1 py-3 text-xl font-bold flex items-center justify-center gap-4 rounded-2xl shadow-xl hover:shadow-2xl transition-all hover:scale-105"
                        >
                          <Check className="w-8 h-8" />
                          {isEditMode ? 'Update Agent' : 'Create Agent'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )
      }
  return (
    <div className="ringnex-page">
    {/* Header */}
    <div className="ringnex-page-header">
  <div className='flex gap-3'>
  <button onClick={()=>window.history.back()}>
          <ArrowLeft color="black"/>
          </button>
          <div>

        <h1 className="ringnex-title">Agent On Call</h1>
        <p className="text-gray-600 text-lg mt-1">Real-time & historical call center analytics</p>
          </div>
  </div>
    </div>
       <div className="mb-4">
        <LiveCallsTable calls={liveCalls} />
      </div>
    </div>

  )
}







