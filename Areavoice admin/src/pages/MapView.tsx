import { useState, useEffect } from 'react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Input } from '../components/ui/input';
import { 
  MapPin, 
  Search, 
  Filter,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2
} from 'lucide-react';
import { supabase } from '../utils/supabase';
import { motion, AnimatePresence } from 'motion/react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useNavigate } from 'react-router';

// Fix default Leaflet icon loading issue in Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const categoryColors: Record<string, string> = {
  pothole:            '#2563EB',
  garbage:            '#10B981',
  broken_streetlight: '#F59E0B',
  water_leakage:      '#06B6D4',
  damaged_road:       '#EF4444',
  illegal_dumping:    '#8B5CF6',
  other:              '#6B7280',
};

const statusColors: Record<string, string> = {
  Pending:      'bg-[#FEF3C7] text-[#F59E0B] border-[#FDE68A]',
  Verified:     'bg-[#DBEAFE] text-[#2563EB] border-[#BFDBFE]',
  Assigned:     'bg-[#CFFAFE] text-[#06B6D4] border-[#A5F3FC]',
  'In Progress':'bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]',
  Resolved:     'bg-[#D1FAE5] text-[#10B981] border-[#A7F3D0]',
  Rejected:     'bg-[#FEE2E2] text-[#EF4444] border-[#FECACA]',
};

const getIcon = (color: string) =>
  L.divIcon({
    className: '',
    html: `<div style="background:${color};width:22px;height:22px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.35)"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });

const formatCategory = (cat: string) =>
  (cat || 'other').replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

// Helper: pan map to center on a selected complaint
const MapPanner = ({ lat, lng }: { lat: number | null; lng: number | null }) => {
  const map = useMap();
  useEffect(() => {
    if (lat && lng) map.panTo([lat, lng], { animate: true });
  }, [lat, lng]);
  return null;
};

export const MapView = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const allCategories = Object.keys(categoryColors);
  const allStatuses = ['Pending', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Rejected'];

  const [enabledCategories, setEnabledCategories] = useState<string[]>(allCategories);
  const [enabledStatuses, setEnabledStatuses] = useState<string[]>(
    ['Pending', 'Verified', 'Assigned', 'In Progress']
  );

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('complaints')
        .select('id, complaint_number, category, status, address, latitude, longitude, photo_url, description, upvotes_count')
        .not('latitude', 'is', null)
        .not('longitude', 'is', null);
      setComplaints(data || []);
      setLoading(false);
    };
    fetch();
  }, []);

  const filtered = complaints.filter(c => {
    const cat = c.category || 'other';
    const stat = c.status || 'Pending';
    const matchesCategory = enabledCategories.includes(cat);
    const matchesStatus = enabledStatuses.includes(stat);
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      q === '' ||
      (c.address && c.address.toLowerCase().includes(q)) ||
      (c.complaint_number && c.complaint_number.toLowerCase().includes(q));
    return matchesCategory && matchesStatus && matchesSearch;
  });

  const selectedComplaint = filtered.find(c => c.id === selectedId) || null;

  const toggleCategory = (cat: string) =>
    setEnabledCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );

  const toggleStatus = (stat: string) =>
    setEnabledStatuses(prev =>
      prev.includes(stat) ? prev.filter(s => s !== stat) : [...prev, stat]
    );

  const mapCenter: [number, number] =
    filtered.length > 0
      ? [filtered[0].latitude, filtered[0].longitude]
      : [20.5937, 78.9629]; // India center fallback

  return (
    <div className="relative -m-6 h-[calc(100vh-64px)] overflow-hidden">

      {/* ── Sidebar ─────────────────────────────── */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            key="sidebar"
            initial={{ x: -420 }}
            animate={{ x: 0 }}
            exit={{ x: -420 }}
            transition={{ type: 'spring', damping: 28, stiffness: 200 }}
            style={{ zIndex: 9999 }}
            className="absolute left-0 top-0 bottom-0 w-96 bg-white shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="p-5 border-b border-[#E5E7EB] flex-shrink-0">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#2563EB]" />
                  <h2 className="text-xl font-bold text-[#1F2937]">Map View</h2>
                </div>
                <Button
                  variant="ghost" size="sm"
                  onClick={() => setSidebarOpen(false)}
                  className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280]" />
                <Input
                  placeholder="Search ID or location..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* Filters */}
            <div className="p-5 border-b border-[#E5E7EB] flex-shrink-0">
              <div className="flex items-center gap-2 mb-3">
                <Filter className="w-4 h-4 text-[#6B7280]" />
                <h3 className="font-semibold text-[#1F2937] text-sm">Filters</h3>
              </div>

              {/* Category filter */}
              <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wide mb-2">Category</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mb-4">
                {allCategories.map(cat => (
                  <div key={cat} className="flex items-center gap-2">
                    <Checkbox
                      id={`cat-${cat}`}
                      checked={enabledCategories.includes(cat)}
                      onCheckedChange={() => toggleCategory(cat)}
                    />
                    <label htmlFor={`cat-${cat}`} className="flex items-center gap-1.5 text-xs cursor-pointer">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ background: categoryColors[cat] }}
                      />
                      {formatCategory(cat)}
                    </label>
                  </div>
                ))}
              </div>

              {/* Status filter */}
              <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wide mb-2">Status</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                {allStatuses.map(stat => (
                  <div key={stat} className="flex items-center gap-2">
                    <Checkbox
                      id={`stat-${stat}`}
                      checked={enabledStatuses.includes(stat)}
                      onCheckedChange={(_: boolean | 'indeterminate') => toggleStatus(stat)}
                    />
                    <label htmlFor={`stat-${stat}`} className="text-xs cursor-pointer">{stat}</label>
                  </div>
                ))}
              </div>
            </div>

            {/* Complaints list */}
            <div className="flex-1 overflow-y-auto">
              <div className="p-5">
                <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wide mb-3">
                  {loading ? 'Loading...' : `${filtered.length} Complaint${filtered.length !== 1 ? 's' : ''}`}
                </p>

                {loading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-6 h-6 text-[#2563EB] animate-spin" />
                  </div>
                ) : filtered.length === 0 ? (
                  <p className="text-sm text-[#6B7280] text-center py-8">No complaints match the current filters.</p>
                ) : (
                  <div className="space-y-3">
                    {filtered.map(c => {
                      const color = categoryColors[c.category || 'other'] || categoryColors.other;
                      const isSelected = c.id === selectedId;
                      return (
                        <motion.div
                          key={c.id}
                          whileHover={{ scale: 1.015 }}
                          onClick={() => setSelectedId(isSelected ? null : c.id)}
                          className={`p-3 rounded-lg border cursor-pointer transition-all ${
                            isSelected
                              ? 'border-[#2563EB] bg-[#EFF6FF] shadow-sm'
                              : 'border-[#E5E7EB] hover:border-[#93C5FD] hover:bg-[#F9FAFB]'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {c.photo_url ? (
                              <img src={c.photo_url} alt="" className="w-11 h-11 rounded-lg object-cover flex-shrink-0" />
                            ) : (
                              <div className="w-11 h-11 rounded-lg bg-[#E5E7EB] flex items-center justify-center flex-shrink-0">
                                <MapPin className="w-4 h-4 text-[#9CA3AF]" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span className="text-xs font-semibold text-[#1F2937] truncate">
                                  {c.complaint_number || c.id.slice(0, 8)}
                                </span>
                                <span
                                  className="text-xs px-1.5 py-0.5 rounded-full font-medium flex-shrink-0"
                                  style={{ background: `${color}20`, color }}
                                >
                                  {formatCategory(c.category)}
                                </span>
                              </div>
                              <p className="text-xs text-[#6B7280] truncate mb-1">
                                {c.address || 'Location unknown'}
                              </p>
                              <div className="flex items-center gap-2">
                                <Badge
                                  variant="outline"
                                  className={`text-xs py-0 px-1.5 ${statusColors[c.status] || ''}`}
                                >
                                  {c.status || 'Pending'}
                                </Badge>
                                <span className="text-xs text-[#9CA3AF]">
                                  {c.upvotes_count || 0} upvotes
                                </span>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Toggle sidebar button (shown when sidebar is closed) */}
      {!sidebarOpen && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          style={{ zIndex: 9999 }}
          className="absolute left-5 top-5 w-10 h-10 bg-white rounded-lg shadow-lg flex items-center justify-center hover:bg-[#F3F4F6] transition-colors"
          onClick={() => setSidebarOpen(true)}
        >
          <ChevronRight className="w-5 h-5 text-[#1F2937]" />
        </motion.button>
      )}

      {/* ── Leaflet Map ─────────────────────────── */}
      <div className="absolute inset-0" style={{ zIndex: 1 }}>
        <MapContainer
          center={mapCenter}
          zoom={12}
          style={{ height: '100%', width: '100%' }}
          zoomControl={false}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="© OpenStreetMap contributors"
          />

          {/* Pan to selected */}
          {selectedComplaint && (
            <MapPanner lat={selectedComplaint.latitude} lng={selectedComplaint.longitude} />
          )}

          {filtered.map(c => (
            <Marker
              key={c.id}
              position={[c.latitude, c.longitude]}
              icon={getIcon(categoryColors[c.category || 'other'] || categoryColors.other)}
              eventHandlers={{ click: () => setSelectedId(c.id) }}
            >
              <Popup>
                <div className="min-w-[160px]">
                  <p className="font-semibold text-sm">{c.complaint_number || c.id.slice(0, 8)}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{formatCategory(c.category)}</p>
                  <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{c.address}</p>
                  <p className="text-xs font-medium mt-1" style={{ color: categoryColors[c.category || 'other'] }}>
                    {c.status}
                  </p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {/* ── Selected Complaint Detail Card ──────── */}
      <AnimatePresence>
        {selectedComplaint && (
          <motion.div
            key="detail-card"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: 'spring', damping: 22 }}
            style={{ zIndex: 9998 }}
            className={`absolute bottom-6 bg-white rounded-2xl shadow-2xl p-5 w-[360px] ${
              sidebarOpen ? 'left-[calc(384px+24px)]' : 'left-6'
            }`}
          >
            {/* Close */}
            <button
              onClick={() => setSelectedId(null)}
              className="absolute top-3 right-3 w-7 h-7 rounded-full flex items-center justify-center hover:bg-[#F3F4F6] transition-colors"
            >
              <X className="w-4 h-4 text-[#6B7280]" />
            </button>

            <div className="flex gap-4 mb-3">
              {selectedComplaint.photo_url ? (
                <img
                  src={selectedComplaint.photo_url}
                  alt=""
                  className="w-20 h-20 rounded-xl object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded-xl bg-[#E5E7EB] flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-6 h-6 text-[#9CA3AF]" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-bold text-[#1F2937] text-sm mb-1 truncate">
                  {selectedComplaint.complaint_number || selectedComplaint.id.slice(0, 8)}
                </p>
                <span
                  className="text-xs font-medium px-2 py-0.5 rounded-full"
                  style={{
                    background: `${categoryColors[selectedComplaint.category || 'other']}20`,
                    color: categoryColors[selectedComplaint.category || 'other'],
                  }}
                >
                  {formatCategory(selectedComplaint.category)}
                </span>
                <p className="text-xs text-[#6B7280] mt-1 line-clamp-2">
                  {selectedComplaint.address || 'Location unknown'}
                </p>
              </div>
            </div>

            {selectedComplaint.description && (
              <p className="text-sm text-[#374151] mb-3 line-clamp-2">
                {selectedComplaint.description}
              </p>
            )}

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className={`text-xs ${statusColors[selectedComplaint.status] || ''}`}
                >
                  {selectedComplaint.status || 'Pending'}
                </Badge>
                <span className="text-xs text-[#9CA3AF]">
                  {selectedComplaint.upvotes_count || 0} upvotes
                </span>
              </div>
              <Button
                size="sm"
                className="bg-[#2563EB] hover:bg-[#1E40AF] text-xs h-7"
                onClick={() => navigate(`/complaints/${selectedComplaint.id}`)}
              >
                View Details →
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
