import React, { useState, useEffect, useMemo } from 'react';
import api from '../../lib/api';
import { Location, User, LocationType } from '../../types';
import {
  Plus,
  Trash2,
  Building2,
  Layers,
  DoorOpen,
  MapPin,
  UserCheck,
  UserPlus,
  Search,
  X,
  CornerDownRight,
} from 'lucide-react';

const TYPE_META: Record<
  LocationType,
  { label: string; icon: React.ComponentType<{ className?: string }>; badgeClass: string; iconBgClass: string }
> = {
  BUILDING: {
    label: 'อาคาร',
    icon: Building2,
    badgeClass: 'bg-primary/10 text-primary border-primary/20',
    iconBgClass: 'bg-primary/10 text-primary',
  },
  FLOOR: {
    label: 'ชั้น',
    icon: Layers,
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    iconBgClass: 'bg-sky-50 text-sky-600',
  },
  ROOM: {
    label: 'ห้อง',
    icon: DoorOpen,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    iconBgClass: 'bg-amber-50 text-amber-600',
  },
  AREA: {
    label: 'พื้นที่',
    icon: MapPin,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    iconBgClass: 'bg-emerald-50 text-emerald-600',
  },
};

export const AdminLocationsPage: React.FC = () => {
  const [locations, setLocations] = useState<Location[]>([]);
  const [managers, setManagers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<LocationType | 'ALL'>('ALL');

  // Form states
  const [name, setName] = useState('');
  const [type, setType] = useState<LocationType>('BUILDING');
  const [parentId, setParentId] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Assign Manager state
  const [assignLoc, setAssignLoc] = useState<Location | null>(null);
  const [selectedMgrId, setSelectedMgrId] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [locRes, usersRes] = await Promise.all([
        api.get('/locations'),
        api.get('/users?role=MANAGER'),
      ]);
      setLocations(locRes.data.data);
      setManagers(usersRes.data.data.filter((u: User) => u.isActive));
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredLocations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return locations.filter((loc) => {
      const matchesType = typeFilter === 'ALL' || loc.type === typeFilter;
      const matchesQuery =
        !q ||
        loc.name.toLowerCase().includes(q) ||
        loc.parent?.name.toLowerCase().includes(q) ||
        loc.locationManager?.manager?.name.toLowerCase().includes(q);
      return matchesType && matchesQuery;
    });
  }, [locations, searchQuery, typeFilter]);

  const stats = useMemo(() => {
    const total = locations.length;
    const buildings = locations.filter((l) => l.type === 'BUILDING').length;
    const assigned = locations.filter((l) => Boolean(l.locationManager?.manager)).length;
    return { total, buildings, assigned, unassigned: total - assigned };
  }, [locations]);

  const handleCreateLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/locations', {
        name,
        type,
        parentId: parentId || null,
      });
      setShowAddModal(false);
      setName('');
      setType('BUILDING');
      setParentId('');
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'ไม่สามารถสร้างสถานที่ได้');
    }
  };

  const openAssignModal = (loc: Location) => {
    setAssignLoc(loc);
    setSelectedMgrId(loc.locationManager?.manager?.id || '');
  };

  const handleSetManager = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignLoc || !selectedMgrId) return;
    try {
      await api.put(`/locations/${assignLoc.id}/manager`, { managerId: selectedMgrId });
      setAssignLoc(null);
      setSelectedMgrId('');
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'ไม่สามารถกำหนดหัวหน้าได้');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('ยืนยันที่จะลบสถานที่นี้?')) return;
    try {
      await api.delete(`/locations/${id}`);
      fetchData();
    } catch (err: any) {
      alert(err.response?.data?.message || 'ไม่สามารถลบสถานที่ได้');
    }
  };

  return (
    <div className="space-y-3.5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text tracking-tight">จัดการอาคารและสถานที่</h1>
          <p className="text-sm text-text-muted mt-0.5">
            กำหนดลำดับชั้นสถานที่ และผูกหัวหน้าผู้ดูแลประจำอาคาร
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white font-medium px-3.5 py-2 rounded-lg text-xs shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>เพิ่มสถานที่</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-surface rounded-lg border border-border p-2 shadow-2xs flex flex-col md:flex-row md:items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาชื่ออาคาร, สถานที่หลัก หรือชื่อหัวหน้าผู้ดูแล..."
            className="w-full pl-8 pr-7 py-1.5 text-xs bg-background/50 border border-border rounded-md text-text placeholder:text-text-light focus:outline-none focus:ring-1.5 focus:ring-secondary/20 focus:border-secondary"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1 flex-wrap">
          {(['ALL', 'BUILDING', 'FLOOR', 'ROOM', 'AREA'] as const).map((t) => {
            const active = typeFilter === t;
            const label = t === 'ALL' ? 'ทั้งหมด' : TYPE_META[t].label;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors border ${
                  active
                    ? 'bg-primary text-white border-primary shadow-2xs'
                    : 'bg-background/60 text-text-muted border-border hover:text-text hover:bg-background'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center py-10 bg-surface rounded-xl border border-border">
          <div className="w-6 h-6 border-2 border-secondary border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          <p className="text-xs text-text-muted">กำลังโหลดข้อมูลสถานที่...</p>
        </div>
      ) : filteredLocations.length === 0 ? (
        <div className="text-center py-12 bg-surface rounded-xl border border-border px-4">
          <Building2 className="w-8 h-8 text-text-light mx-auto mb-2" />
          <p className="text-sm font-semibold text-text">ไม่พบข้อมูลสถานที่</p>
          <p className="text-xs text-text-muted mt-0.5">
            {searchQuery || typeFilter !== 'ALL'
              ? 'ลองเปลี่ยนคำค้นหาหรือตัวกรองประเภทสถานที่'
              : 'เริ่มต้นด้วยการเพิ่มอาคารหรือสถานที่ใหม่เข้าสู่ระบบ'}
          </p>
          {(searchQuery || typeFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setTypeFilter('ALL');
              }}
              className="mt-3 inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium border border-border bg-background hover:bg-surface text-text transition-colors"
            >
              ล้างตัวกรอง
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {filteredLocations.map((loc) => {
            const meta = TYPE_META[loc.type];
            const TypeIcon = meta.icon;
            const manager = loc.locationManager?.manager;
            const managerInitial = manager?.name?.trim()?.charAt(0) || '?';

            return (
              <div
                key={loc.id}
                className="group bg-surface rounded-xl border border-border shadow-2xs hover:shadow-xs hover:border-secondary/30 transition-all duration-150 flex flex-col justify-between overflow-hidden"
              >
                <div className="p-3.5 space-y-2.5">
                  {/* Card Top: Icon + Type Badge + Delete */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${meta.iconBgClass}`}
                      >
                        <TypeIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span
                          className={`inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-semibold border ${meta.badgeClass}`}
                        >
                          {meta.label} · {loc.type}
                        </span>
                        <h2 className="text-xs font-bold text-text leading-tight truncate mt-0.5">
                          {loc.name}
                        </h2>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(loc.id)}
                      title="ลบสถานที่"
                      className="text-text-light hover:text-rose-600 hover:bg-rose-50 p-1 rounded-md transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Parent Info */}
                  <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
                    <CornerDownRight className="w-3 h-3 text-text-light shrink-0" />
                    {loc.parent ? (
                      <span className="truncate">
                        สังกัด: <span className="font-medium text-text">{loc.parent.name}</span>
                      </span>
                    ) : (
                      <span className="text-text-light">ระดับบนสุด (ไม่มีสถานที่หลัก)</span>
                    )}
                  </div>

                  {/* Manager Box */}
                  <div
                    className={`rounded-lg px-2.5 py-2 border ${
                      manager
                        ? 'bg-background/50 border-border/70'
                        : 'bg-background/20 border-dashed border-border'
                    }`}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-1">
                      หัวหน้าผู้รับผิดชอบ
                    </p>
                    {manager ? (
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-full bg-secondary/15 text-secondary font-bold text-[10px] flex items-center justify-center shrink-0">
                          {managerInitial}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-text truncate leading-tight">{manager.name}</p>
                          <p className="text-[10px] text-text-muted truncate leading-tight mt-0.5">{manager.email}</p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[11px] text-text-light py-0.5">ยังไม่ได้กำหนดหัวหน้าผู้ดูแล</p>
                    )}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-3.5 py-2 bg-background/40 border-t border-border flex items-center justify-between gap-2">
                  <span className="text-[11px] text-text-muted truncate">
                    {manager ? 'พร้อมรับงานแจ้งซ่อม' : 'รอมอบหมายหัวหน้า'}
                  </span>
                  <button
                    type="button"
                    onClick={() => openAssignModal(loc)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors shrink-0 ${
                      manager
                        ? 'bg-surface hover:bg-background text-text border border-border'
                        : 'bg-secondary/10 hover:bg-secondary/20 text-secondary border border-secondary/20'
                    }`}
                  >
                    {manager ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>เปลี่ยนหัวหน้า</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>กำหนดหัวหน้า</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-text/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-surface rounded-2xl max-w-md w-full p-6 shadow-xl border border-border space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-text">เพิ่มสถานที่ใหม่</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-text-muted hover:text-text p-1 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateLocation} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">
                  ชื่อสถานที่
                </label>
                <input
                  type="text"
                  required
                  placeholder="เช่น อาคาร 1, อาคารสำนักงานใหญ่"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-surface text-text focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">
                  ประเภท
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as LocationType)}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-surface text-text focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary"
                >
                  <option value="BUILDING">BUILDING (อาคาร/ตึก)</option>
                  <option value="FLOOR">FLOOR (ชั้น)</option>
                  <option value="ROOM">ROOM (ห้อง)</option>
                  <option value="AREA">AREA (พื้นที่/บริเวณ)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">
                  สถานที่หลัก (ถ้ามี)
                </label>
                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-surface text-text focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary"
                >
                  <option value="">-- เป็นระดับบนสุด (เช่น ตึก) --</option>
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-medium text-text-muted hover:text-text transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors shadow-sm"
                >
                  บันทึก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Manager Modal */}
      {assignLoc && (
        <div className="fixed inset-0 bg-text/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-surface rounded-2xl max-w-md w-full p-6 shadow-xl border border-border space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-text">กำหนดหัวหน้าผู้ดูแลสถานที่</h3>
                <p className="text-xs text-text-muted mt-0.5">{assignLoc.name}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAssignLoc(null);
                  setSelectedMgrId('');
                }}
                className="text-text-muted hover:text-text p-1 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSetManager} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted mb-1">
                  เลือกหัวหน้างาน (Manager)
                </label>
                <select
                  required
                  value={selectedMgrId}
                  onChange={(e) => setSelectedMgrId(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-surface text-text focus:outline-none focus:ring-2 focus:ring-secondary/20 focus:border-secondary"
                >
                  <option value="">-- เลือกหัวหน้า --</option>
                  {managers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 border-t border-border flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAssignLoc(null);
                    setSelectedMgrId('');
                  }}
                  className="px-4 py-2 text-xs font-medium text-text-muted hover:text-text transition-colors"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={!selectedMgrId}
                  className="bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-lg text-xs font-medium disabled:opacity-50 transition-colors shadow-sm"
                >
                  บันทึกหัวหน้าประจำสถานที่
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
