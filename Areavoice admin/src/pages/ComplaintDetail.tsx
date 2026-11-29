import React from 'react';
import { useParams, useNavigate } from 'react-router';
import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import {
  ArrowLeft, MapPin, Phone, Mail, Eye, ArrowUp,
  CheckCircle, AlertTriangle, Clock, Building2, Loader2, X,
} from 'lucide-react';
import { formatDate } from '../utils/mockData';
import { supabase } from '../utils/supabase';
import { motion } from 'motion/react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const customRedIcon = L.divIcon({
  className: '',
  html: `<div style="background:#EF4444;width:16px;height:16px;border-radius:50%;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.3)"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const normalizeStatus = (s: string) => (s || '').toLowerCase().replace(/ /g, '_');

const STATUS_COLORS: Record<string, string> = {
  Pending:       'bg-[#FEF3C7] text-[#F59E0B] border-[#FDE68A]',
  Verified:      'bg-[#DBEAFE] text-[#2563EB] border-[#BFDBFE]',
  Assigned:      'bg-[#CFFAFE] text-[#06B6D4] border-[#A5F3FC]',
  'In Progress': 'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]',
  Resolved:      'bg-[#D1FAE5] text-[#10B981] border-[#A7F3D0]',
  Rejected:      'bg-[#FEE2E2] text-[#EF4444] border-[#FECACA]',
};

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending', verified: 'Verified', assigned: 'Assigned',
  in_progress: 'In Progress', resolved: 'Resolved', rejected: 'Rejected',
};

export const ComplaintDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [complaint, setComplaint]       = useState<any>(null);
  const [loading, setLoading]           = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [departments, setDepartments]   = useState<any[]>([]);
  const [workers, setWorkers]           = useState<any[]>([]);
  const [selectedDept, setSelectedDept]   = useState('');
  const [selectedWorker, setSelectedWorker] = useState('');
  const [modalOpen, setModalOpen]       = useState(false);
  const [workerLoading, setWorkerLoading] = useState(false);
  const [errorMsg, setErrorMsg]         = useState('');
  const [successMsg, setSuccessMsg]     = useState('');

  // ── Data fetching ──────────────────────────────────────────────────────────
  const fetchComplaint = useCallback(async () => {
    const { data } = await supabase.from('complaints').select('*').eq('id', id).single();
    if (data) setComplaint(data);
    setLoading(false);
  }, [id]);

  useEffect(() => { if (id) fetchComplaint(); }, [id, fetchComplaint]);

  useEffect(() => {
    supabase.from('departments').select('id, name').order('name')
      .then(({ data }) => { if (data) setDepartments(data); });
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    setWorkerLoading(true);
    const run = async () => {
      let q = supabase.from('profiles').select('id, name, worker_id, department_id').eq('role', 'worker');
      if (selectedDept) q = q.eq('department_id', selectedDept);
      const { data, error } = await q;
      if (selectedDept && (!data || data.length === 0) && !error) {
        const { data: all } = await supabase.from('profiles').select('id, name, worker_id, department_id').eq('role', 'worker');
        setWorkers(all || []);
      } else {
        setWorkers(data || []);
      }
      setWorkerLoading(false);
    };
    run();
  }, [selectedDept, modalOpen]);

  // ── Actions ────────────────────────────────────────────────────────────────
  const updateStatus = async (status: string) => {
    setActionLoading(true);
    const { error } = await supabase.from('complaints').update({ status }).eq('id', id);
    if (!error) { setSuccessMsg(`Status updated to ${status}`); await fetchComplaint(); setTimeout(() => setSuccessMsg(''), 3000); }
    else setErrorMsg(`Failed: ${error.message}`);
    setActionLoading(false);
  };

  const handleAssign = async () => {
    if (!selectedDept || !selectedWorker) return;
    setActionLoading(true);
    setErrorMsg('');
    const dept   = departments.find((d: any) => d.id === selectedDept);
    const worker = workers.find((w: any) => w.id === selectedWorker);
    if (!dept || !worker) { setErrorMsg('Department or worker not found.'); setActionLoading(false); return; }

    const { error } = await supabase.from('complaints').update({
      status: 'Assigned', department_id: dept.id, department_assigned: dept.name,
      worker_id: worker.id, worker_assigned: worker.name,
    }).eq('id', id);
    if (error) { setErrorMsg(`Assignment failed: ${error.message}`); setActionLoading(false); return; }

    const { data: existing } = await supabase.from('worker_tasks').select('id').eq('complaint_id', id).maybeSingle();
    if (!existing) {
      await supabase.from('worker_tasks').insert({ complaint_id: id, worker_id: worker.id, status: 'not_started', priority: 'medium' });
    } else {
      await supabase.from('worker_tasks').update({ worker_id: worker.id, status: 'not_started' }).eq('id', existing.id);
    }
    await supabase.from('notifications').insert({
      user_id: worker.id, title: 'New Complaint Assigned',
      body: `You have been assigned complaint ${complaint?.complaint_number || id}`,
      type: 'assignment', complaint_id: id,
    });

    await fetchComplaint();
    setModalOpen(false); setSelectedDept(''); setSelectedWorker('');
    setSuccessMsg(`✅ Assigned to ${worker.name} (${dept.name})`);
    setTimeout(() => setSuccessMsg(''), 4000);
    setActionLoading(false);
  };

  const openModal  = () => { setSelectedDept(''); setSelectedWorker(''); setErrorMsg(''); setModalOpen(true); };
  const closeModal = () => { if (actionLoading) return; setModalOpen(false); setSelectedDept(''); setSelectedWorker(''); setErrorMsg(''); };

  // ── Portal Modal — called as {renderModal()}, NOT as <RenderModal/> ────────
  // This pattern bypasses JSX component type checking for ReactPortal entirely.
  const renderModal = () => {
    if (!modalOpen) return null;
    const title = ['assigned', 'in_progress'].includes(ns ?? '')
      ? 'Reassign Department & Worker' : 'Assign Department & Worker';

    return createPortal(
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div onClick={closeModal} style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)' }} />
        <div onClick={e => e.stopPropagation()}
          style={{ position: 'relative', zIndex: 1, background: 'white', borderRadius: 12, padding: 24, width: '100%', maxWidth: 480, margin: '0 16px', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <h2 style={{ fontSize: 18, fontWeight: 600, color: '#1F2937', margin: 0 }}>{title}</h2>
            <button onClick={closeModal} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6B7280', display: 'flex' }}><X size={20} /></button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Department */}
            <div>
              <label style={{ display: 'block', fontSize: 14, fontWeight: 500, color: '#1F2937', marginBottom: 6 }}>Department</label>
              <select value={selectedDept} onChange={e => { setSelectedDept(e.target.value); setSelectedWorker(''); }}
                style={{ width: '100%', height: 38, padding: '0 12px', borderRadius: 8, border: '1px solid #D1D5DB', fontSize: 14, color: '#1F2937', background: 'white', outline: 'none' }}>
                <option value="">— Select Department —</option>
                {departments.map((d: any) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            {/* Worker */}
            <div>
              <label style={{ display: 'block', fontSize: 14, fontWeight: 500, color: '#1F2937', marginBottom: 6 }}>Worker</label>
              {workerLoading
                ? <div style={{ color: '#6B7280', fontSize: 14, padding: '8px 0' }}>Loading workers...</div>
                : <>
                    <select value={selectedWorker} onChange={e => setSelectedWorker(e.target.value)} disabled={!selectedDept}
                      style={{ width: '100%', height: 38, padding: '0 12px', borderRadius: 8, border: '1px solid #D1D5DB', fontSize: 14, color: '#1F2937', background: 'white', outline: 'none', opacity: selectedDept ? 1 : 0.5 }}>
                      <option value="">{!selectedDept ? '— Select a department first —' : workers.length === 0 ? '— No workers available —' : '— Select Worker —'}</option>
                      {workers.map((w: any) => <option key={w.id} value={w.id}>{w.name}{w.worker_id ? ` (${w.worker_id})` : ''}</option>)}
                    </select>
                    {selectedDept && workers.length === 0 && !workerLoading &&
                      <p style={{ fontSize: 12, color: '#F59E0B', marginTop: 4 }}>No workers in this department.</p>}
                  </>}
            </div>
            {errorMsg && <div style={{ background: '#FEE2E2', border: '1px solid #FECACA', borderRadius: 8, padding: '10px 14px', fontSize: 14, color: '#991B1B' }}>{errorMsg}</div>}
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={closeModal} disabled={actionLoading}
                style={{ flex: 1, height: 40, borderRadius: 8, border: '1px solid #D1D5DB', background: 'white', fontSize: 14, fontWeight: 500, color: '#374151', cursor: actionLoading ? 'not-allowed' : 'pointer', opacity: actionLoading ? 0.6 : 1 }}>
                Cancel
              </button>
              <button onClick={handleAssign} disabled={!selectedDept || !selectedWorker || actionLoading}
                style={{ flex: 1, height: 40, borderRadius: 8, border: 'none', background: (!selectedDept || !selectedWorker || actionLoading) ? '#93C5FD' : '#2563EB', fontSize: 14, fontWeight: 500, color: 'white', cursor: (!selectedDept || !selectedWorker || actionLoading) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                {actionLoading ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Assigning...</> : 'Confirm Assignment'}
              </button>
            </div>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  // ── Loading / not found states ─────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-[#2563EB] animate-spin mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-[#1F2937]">Loading complaint...</h2>
        </div>
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-[#1F2937] mb-2">Complaint Not Found</h2>
          <p className="text-[#6B7280] mb-4">The complaint you're looking for doesn't exist.</p>
          <Button onClick={() => navigate('/complaints')} className="bg-[#2563EB] hover:bg-[#1E40AF]">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Complaints
          </Button>
        </div>
      </div>
    );
  }

  const ns          = normalizeStatus(complaint.status);
  const statusLabel = STATUS_LABELS[ns] || complaint.status;
  const statusColor = STATUS_COLORS[complaint.status] || STATUS_COLORS[Object.keys(STATUS_COLORS).find(k => normalizeStatus(k) === ns) || ''] || '';
  const lat = complaint.latitude;
  const lng = complaint.longitude;

  // ── Main render ────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 max-w-7xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="sm" onClick={() => navigate('/complaints')} className="gap-2">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-[#1F2937]">Complaint {complaint.complaint_number}</h1>
            <p className="text-[#6B7280] text-sm mt-1">Submitted on {formatDate(new Date(complaint.created_at))}</p>
          </div>
        </div>
        <Badge variant="outline" className={`text-base px-4 py-2 ${statusColor}`}>{statusLabel}</Badge>
      </div>

      {/* Toasts */}
      {successMsg && (
        <div className="bg-[#D1FAE5] border border-[#A7F3D0] text-[#065F46] rounded-lg px-4 py-3 text-sm flex items-center gap-2">
          <CheckCircle className="w-4 h-4" /> {successMsg}
        </div>
      )}
      {errorMsg && !modalOpen && (
        <div className="bg-[#FEE2E2] border border-[#FECACA] text-[#991B1B] rounded-lg px-4 py-3 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Left column ── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Photo */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl p-6 border border-[#E5E7EB]">
            {complaint.photo_url
              ? <img src={complaint.photo_url} alt="Complaint" className="w-full h-96 object-cover rounded-lg" />
              : <div className="w-full h-48 bg-[#F3F4F6] rounded-lg flex items-center justify-center text-[#6B7280]">No photo submitted</div>
            }
          </motion.div>

          {/* Details */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-white rounded-xl p-6 border border-[#E5E7EB] space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-[#1F2937] mb-2">Category</h3>
              <Badge variant="outline" className="text-base px-4 py-2">
                {complaint.category?.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
              </Badge>
            </div>
            {complaint.description && (
              <div>
                <h3 className="text-lg font-semibold text-[#1F2937] mb-2">Description</h3>
                <p className="text-[#6B7280] leading-relaxed">{complaint.description}</p>
              </div>
            )}
            <div>
              <h3 className="text-lg font-semibold text-[#1F2937] mb-3">Location</h3>
              {complaint.address && (
                <div className="flex items-start gap-3 mb-4">
                  <MapPin className="w-5 h-5 text-[#6B7280] mt-1 flex-shrink-0" />
                  <p className="text-[#1F2937]">{complaint.address}</p>
                </div>
              )}
              {lat && lng ? (
                <div style={{ height: '240px', width: '100%', borderRadius: '8px', overflow: 'hidden' }}>
                  <MapContainer center={[lat, lng]} zoom={15} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap contributors" />
                    <Marker position={[lat, lng]} icon={customRedIcon}><Popup>Complaint Location</Popup></Marker>
                  </MapContainer>
                </div>
              ) : (
                <div className="w-full h-48 bg-[#F3F4F6] rounded-lg flex items-center justify-center text-[#6B7280]">
                  <MapPin className="w-8 h-8 mr-2" /> Location coordinates not available
                </div>
              )}
              {lat && lng && <p className="text-xs text-[#6B7280] mt-2">Coordinates: {lat.toFixed(6)}, {lng.toFixed(6)}</p>}
            </div>
          </motion.div>

          {/* Timeline */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-white rounded-xl p-6 border border-[#E5E7EB]">
            <h3 className="text-lg font-semibold text-[#1F2937] mb-6">Activity Timeline</h3>
            <div className="space-y-6">
              <div className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-[#DBEAFE] flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-[#2563EB]" />
                  </div>
                  <div className="w-0.5 flex-1 bg-[#E5E7EB] mt-2" />
                </div>
                <div className="flex-1 pb-6">
                  <p className="font-medium text-[#1F2937]">Complaint Submitted</p>
                  <p className="text-sm text-[#6B7280]">By {complaint.citizen_name || 'Citizen'} • {formatDate(new Date(complaint.created_at))}</p>
                </div>
              </div>
              {ns !== 'pending' && ns !== 'rejected' && (
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 rounded-full bg-[#D1FAE5] flex items-center justify-center">
                      <CheckCircle className="w-5 h-5 text-[#10B981]" />
                    </div>
                    {ns !== 'verified' && <div className="w-0.5 flex-1 bg-[#E5E7EB] mt-2" />}
                  </div>
                  <div className="flex-1 pb-6">
                    <p className="font-medium text-[#1F2937]">Verified by Admin</p>
                    <p className="text-sm text-[#6B7280]">Complaint verified and approved</p>
                  </div>
                </div>
              )}
              {['assigned', 'in_progress', 'resolved'].includes(ns) && (
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 rounded-full bg-[#CFFAFE] flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-[#06B6D4]" />
                    </div>
                    {['in_progress', 'resolved'].includes(ns) && <div className="w-0.5 flex-1 bg-[#E5E7EB] mt-2" />}
                  </div>
                  <div className="flex-1 pb-6">
                    <p className="font-medium text-[#1F2937]">Assigned to {complaint.department_assigned || 'Department'}</p>
                    {complaint.worker_assigned && <p className="text-sm text-[#6B7280]">Worker: {complaint.worker_assigned}</p>}
                  </div>
                </div>
              )}
              {['in_progress', 'resolved'].includes(ns) && (
                <div className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 rounded-full bg-[#FEF3C7] flex items-center justify-center">
                      <Clock className="w-5 h-5 text-[#F59E0B]" />
                    </div>
                    {ns === 'resolved' && <div className="w-0.5 flex-1 bg-[#E5E7EB] mt-2" />}
                  </div>
                  <div className="flex-1 pb-6">
                    <p className="font-medium text-[#1F2937]">Work In Progress</p>
                    <p className="text-sm text-[#6B7280]">Field worker is actively working on this</p>
                  </div>
                </div>
              )}
              {ns === 'resolved' && (
                <div className="flex gap-4">
                  <div className="w-10 h-10 rounded-full bg-[#D1FAE5] flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-[#10B981]" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-[#1F2937]">Complaint Resolved</p>
                    <p className="text-sm text-[#6B7280]">{complaint.resolved_at ? `Completed on ${formatDate(new Date(complaint.resolved_at))}` : 'Issue has been resolved'}</p>
                  </div>
                </div>
              )}
              {ns === 'rejected' && (
                <div className="flex gap-4">
                  <div className="w-10 h-10 rounded-full bg-[#FEE2E2] flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-[#EF4444]" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-[#1F2937]">Complaint Rejected</p>
                    <p className="text-sm text-[#6B7280]">Marked as invalid or fraudulent by admin</p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* ── Right column ── */}
        <div className="space-y-6">

          {/* Citizen */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-xl p-6 border border-[#E5E7EB]">
            <h3 className="text-lg font-semibold text-[#1F2937] mb-4">Citizen Details</h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center text-white font-medium">
                  {(complaint.citizen_name || 'C').charAt(0).toUpperCase()}
                </div>
                <p className="font-medium text-[#1F2937]">{complaint.citizen_name || 'Unknown'}</p>
              </div>
              <div className="space-y-2">
                {complaint.citizen_phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-[#6B7280]" />
                    <span className="text-[#1F2937]">{complaint.citizen_phone}</span>
                  </div>
                )}
                {complaint.citizen_email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="w-4 h-4 text-[#6B7280]" />
                    <span className="text-[#1F2937]">{complaint.citizen_email}</span>
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* Engagement */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
            className="bg-white rounded-xl p-6 border border-[#E5E7EB]">
            <h3 className="text-lg font-semibold text-[#1F2937] mb-4">Engagement</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><ArrowUp className="w-4 h-4 text-[#EF4444]" /><span className="text-sm text-[#6B7280]">Upvotes</span></div>
                <span className="font-semibold text-[#1F2937]">{complaint.upvotes_count || 0}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Eye className="w-4 h-4 text-[#6B7280]" /><span className="text-sm text-[#6B7280]">Views</span></div>
                <span className="font-semibold text-[#1F2937]">{complaint.views_count || 0}</span>
              </div>
            </div>
          </motion.div>

          {/* Assignment info */}
          {complaint.department_assigned && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }}
              className="bg-white rounded-xl p-6 border border-[#E5E7EB]">
              <h3 className="text-lg font-semibold text-[#1F2937] mb-4">Assignment</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <Building2 className="w-4 h-4 text-[#6B7280]" />
                  <div><p className="text-xs text-[#6B7280]">Department</p><p className="font-medium text-[#1F2937]">{complaint.department_assigned}</p></div>
                </div>
                {complaint.worker_assigned && (
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#2563EB] to-[#1E40AF] flex items-center justify-center text-white text-xs font-medium">
                      {complaint.worker_assigned.charAt(0)}
                    </div>
                    <div><p className="text-xs text-[#6B7280]">Worker</p><p className="font-medium text-[#1F2937]">{complaint.worker_assigned}</p></div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Admin Actions */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}
            className="bg-white rounded-xl p-6 border border-[#E5E7EB]">
            <h3 className="text-lg font-semibold text-[#1F2937] mb-4">Admin Actions</h3>
            <div className="space-y-3">
              {ns === 'pending' && (
                <>
                  <Button className="w-full bg-[#2563EB] hover:bg-[#1E40AF]" onClick={() => updateStatus('Verified')} disabled={actionLoading}>
                    {actionLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle className="w-4 h-4 mr-2" />}
                    Verify Complaint
                  </Button>
                  <Button variant="outline" className="w-full text-[#EF4444] border-[#EF4444] hover:bg-[#FEE2E2]" onClick={() => updateStatus('Rejected')} disabled={actionLoading}>
                    <AlertTriangle className="w-4 h-4 mr-2" /> Mark as Fraudulent
                  </Button>
                </>
              )}
              {ns === 'verified' && (
                <Button className="w-full bg-[#2563EB] hover:bg-[#1E40AF]" onClick={openModal}>
                  <Building2 className="w-4 h-4 mr-2" /> Assign Department &amp; Worker
                </Button>
              )}
              {(ns === 'assigned' || ns === 'in_progress') && (
                <>
                  <Button variant="outline" className="w-full" onClick={openModal}>Reassign Department / Worker</Button>
                  {ns === 'assigned' && (
                    <Button variant="outline" className="w-full text-[#F59E0B] border-[#F59E0B] hover:bg-[#FEF3C7]" onClick={() => updateStatus('In Progress')} disabled={actionLoading}>
                      {actionLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Clock className="w-4 h-4 mr-2" />} Mark as In Progress
                    </Button>
                  )}
                  {ns === 'in_progress' && (
                    <Button className="w-full bg-[#10B981] hover:bg-[#059669]" onClick={() => updateStatus('Resolved')} disabled={actionLoading}>
                      {actionLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle className="w-4 h-4 mr-2" />} Mark as Resolved
                    </Button>
                  )}
                </>
              )}
              {ns === 'resolved' && (
                <Button variant="outline" className="w-full" onClick={() => updateStatus('Pending')} disabled={actionLoading}>Reopen Complaint</Button>
              )}
              {ns === 'rejected' && (
                <Button variant="outline" className="w-full" onClick={() => updateStatus('Pending')} disabled={actionLoading}>Restore to Pending</Button>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Portal modal — called as function, not JSX component */}
      {renderModal()}

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};
