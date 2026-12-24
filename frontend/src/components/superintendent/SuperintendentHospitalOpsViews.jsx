import { useEffect, useState } from 'react';
import { AlertTriangle, BedDouble, Pill, Plus, Scissors, Trash2 } from 'lucide-react';
import StatCard from '../StatCard';
import StatusBadge from '../StatusBadge';

export function SuperintendentBedsView({ patients }) {
  const [beds, setBeds] = useState(() => {
    const saved = localStorage.getItem('hms_superintendent_beds_v2');
    return saved ? JSON.parse(saved) : [];
  });
  const [newBedNumber, setNewBedNumber] = useState('');
  const [newWard, setNewWard] = useState('');
  const [newDept, setNewDept] = useState('');
  const [newStatus, setNewStatus] = useState('AVAILABLE');

  const [assignBed, setAssignBed] = useState('');
  const [assignPatient, setAssignPatient] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    localStorage.setItem('hms_superintendent_beds_v2', JSON.stringify(beds));
  }, [beds]);

  const handleAddBed = (e) => {
    e.preventDefault();
    setMsg('');
    const bedNum = newBedNumber.trim().toUpperCase();
    if (!bedNum || !newWard.trim() || !newDept.trim()) return;
    if (beds.some((b) => b.bedNumber === bedNum)) {
      return setMsg(`Bed ${bedNum} already exists.`);
    }
    setBeds((prev) => [
      ...prev,
      {
        bedNumber: bedNum,
        ward: newWard.trim(),
        department: newDept.trim(),
        status: newStatus,
        patientId: '',
        admissionDate: '',
      },
    ]);
    setNewBedNumber('');
    setNewWard('');
    setNewDept('');
    setMsg(`Added bed ${bedNum}.`);
  };

  const handleAllocate = (e) => {
    e.preventDefault();
    setMsg('');
    if (!assignBed || !assignPatient) return setMsg('Select both a bed and a patient.');
    const alreadyAdmitted = beds.find((b) => b.patientId === assignPatient && b.status === 'OCCUPIED');
    if (alreadyAdmitted) {
      return setMsg(`Patient ${assignPatient} is already assigned to bed ${alreadyAdmitted.bedNumber}.`);
    }
    const target = beds.find((b) => b.bedNumber === assignBed);
    if (!target || target.status !== 'AVAILABLE') {
      return setMsg(`Bed ${assignBed} is not available for allocation.`);
    }
    setBeds((prev) =>
      prev.map((b) =>
        b.bedNumber === assignBed
          ? { ...b, status: 'OCCUPIED', patientId: assignPatient, admissionDate: new Date().toISOString().slice(0, 10) }
          : b
      )
    );
    setMsg(`Admitted ${assignPatient} to ${assignBed}.`);
  };

  const handleUpdateBedStatus = (bedNumber, nextStatus) => {
    setBeds((prev) =>
      prev.map((b) =>
        b.bedNumber === bedNumber
          ? {
              ...b,
              status: nextStatus,
              patientId: nextStatus === 'OCCUPIED' ? b.patientId : '',
              admissionDate: nextStatus === 'OCCUPIED' ? b.admissionDate : '',
            }
          : b
      )
    );
  };

  const handleDeleteBed = (bedNumber) => {
    setBeds((prev) => prev.filter((b) => b.bedNumber !== bedNumber));
  };

  const available = beds.filter((b) => b.status === 'AVAILABLE').length;
  const occupied = beds.filter((b) => b.status === 'OCCUPIED').length;
  const reserved = beds.filter((b) => b.status === 'RESERVED').length;
  const maintenance = beds.filter((b) => b.status === 'MAINTENANCE').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="grid-stats">
        <StatCard label="Total Beds" value={beds.length} icon={BedDouble} />
        <StatCard label="Available Beds" value={available} icon={BedDouble} />
        <StatCard label="Occupied Beds" value={occupied} icon={BedDouble} />
        <StatCard label="Reserved / Maint." value={reserved + maintenance} icon={BedDouble} />
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Add New Bed / Ward</h3>
        {msg && <p style={{ color: '#0f766e', fontWeight: 600 }}>{msg}</p>}
        <form onSubmit={handleAddBed} style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input className="input" style={{ maxWidth: 150 }} placeholder="Bed No (e.g. ICU-101)" value={newBedNumber} onChange={(e) => setNewBedNumber(e.target.value)} required />
          <input className="input" style={{ maxWidth: 180 }} placeholder="Ward Name (e.g. ICU)" value={newWard} onChange={(e) => setNewWard(e.target.value)} required />
          <input className="input" style={{ maxWidth: 180 }} placeholder="Department" value={newDept} onChange={(e) => setNewDept(e.target.value)} required />
          <select className="input" style={{ maxWidth: 160 }} value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
            <option value="AVAILABLE">AVAILABLE</option>
            <option value="RESERVED">RESERVED</option>
            <option value="MAINTENANCE">MAINTENANCE</option>
          </select>
          <button type="submit" className="btn btn-primary"><Plus size={15} /> Add Bed</button>
        </form>
      </div>

      {beds.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Admit / Allocate Patient to Bed</h3>
          <form onSubmit={handleAllocate} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <select className="input" style={{ maxWidth: 230 }} value={assignBed} onChange={(e) => setAssignBed(e.target.value)}>
              <option value="">Select Available Bed</option>
              {beds.filter((b) => b.status === 'AVAILABLE').map((b) => (
                <option key={b.bedNumber} value={b.bedNumber}>
                  {b.bedNumber} ({b.ward})
                </option>
              ))}
            </select>
            <select className="input" style={{ maxWidth: 260 }} value={assignPatient} onChange={(e) => setAssignPatient(e.target.value)}>
              <option value="">Select Registered Patient</option>
              {patients.map((p) => (
                <option key={p.patientId} value={p.patientId}>
                  {p.fullName} ({p.patientId})
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-primary">Allocate Bed</button>
          </form>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Ward & Bed Occupancy ({beds.length})</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Bed Number</th>
                <th>Ward</th>
                <th>Department</th>
                <th>Patient ID</th>
                <th>Admission Date</th>
                <th>Status</th>
                <th>Modify</th>
              </tr>
            </thead>
            <tbody>
              {beds.map((b) => (
                <tr key={b.bedNumber}>
                  <td><strong>{b.bedNumber}</strong></td>
                  <td>{b.ward}</td>
                  <td>{b.department}</td>
                  <td>{b.patientId || '—'}</td>
                  <td>{b.admissionDate || '—'}</td>
                  <td><StatusBadge status={b.status === 'AVAILABLE' ? 'CONFIRMED' : b.status === 'OCCUPIED' ? 'PENDING' : 'CANCELLED'} /></td>
                  <td style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {b.status === 'OCCUPIED' ? (
                      <button type="button" className="btn btn-outline" onClick={() => handleUpdateBedStatus(b.bedNumber, 'AVAILABLE')}>
                        Discharge
                      </button>
                    ) : (
                      <select
                        className="input"
                        style={{ maxWidth: 145, padding: '0.25rem 0.5rem' }}
                        value={b.status}
                        onChange={(e) => handleUpdateBedStatus(b.bedNumber, e.target.value)}
                      >
                        <option value="AVAILABLE">AVAILABLE</option>
                        <option value="RESERVED">RESERVED</option>
                        <option value="MAINTENANCE">MAINTENANCE</option>
                      </select>
                    )}
                    <button type="button" className="btn btn-outline" onClick={() => handleDeleteBed(b.bedNumber)}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {beds.length === 0 && (
                <tr><td colSpan="7" className="muted">No beds configured yet. Add beds above to manage ward occupancy.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SuperintendentEmergencyView({ doctors, patients }) {
  const [cases, setCases] = useState(() => {
    const saved = localStorage.getItem('hms_superintendent_emergency_v2');
    return saved ? JSON.parse(saved) : [];
  });
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [priority, setPriority] = useState('CRITICAL');

  useEffect(() => {
    localStorage.setItem('hms_superintendent_emergency_v2', JSON.stringify(cases));
  }, [cases]);

  const handleAddCase = (e) => {
    e.preventDefault();
    if (!patientId || !doctorId) return;
    const doc = doctors.find((d) => d.doctorId === doctorId);
    setCases((prev) => [
      {
        caseId: `EMG-${Date.now().toString().slice(-5)}`,
        patientId,
        doctorId,
        department: doc?.specialization || 'Emergency',
        priority,
        status: 'ACTIVE',
        admittedAt: new Date().toLocaleString(),
      },
      ...prev,
    ]);
    setPatientId('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card">
        <h3 style={{ marginTop: 0 }}>
          <AlertTriangle size={18} style={{ verticalAlign: 'middle', marginRight: 6, color: '#dc2626' }} />
          Emergency Triage & Admissions ({cases.filter((c) => c.status === 'ACTIVE').length} Active)
        </h3>
        <form onSubmit={handleAddCase} style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <select className="input" style={{ maxWidth: 230 }} value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
            <option value="">Select Patient</option>
            {patients.map((p) => (
              <option key={p.patientId} value={p.patientId}>{p.fullName} ({p.patientId})</option>
            ))}
          </select>
          <select className="input" style={{ maxWidth: 230 }} value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
            <option value="">Assign On-Call Doctor</option>
            {doctors.map((d) => (
              <option key={d.doctorId} value={d.doctorId}>{d.fullName} ({d.specialization})</option>
            ))}
          </select>
          <select className="input" style={{ maxWidth: 160 }} value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MODERATE">MODERATE</option>
          </select>
          <button type="submit" className="btn btn-danger">Log Emergency Case</button>
        </form>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Case ID</th>
                <th>Patient ID</th>
                <th>Assigned Doctor</th>
                <th>Department</th>
                <th>Priority</th>
                <th>Admission Time</th>
                <th>Status</th>
                <th>Modify</th>
              </tr>
            </thead>
            <tbody>
              {cases.map((c) => (
                <tr key={c.caseId}>
                  <td><code>{c.caseId}</code></td>
                  <td>{c.patientId}</td>
                  <td>{c.doctorId}</td>
                  <td>{c.department}</td>
                  <td>
                    <select
                      className="input"
                      style={{ maxWidth: 125, padding: '0.25rem 0.4rem', fontWeight: 700 }}
                      value={c.priority}
                      onChange={(e) =>
                        setCases((prev) => prev.map((x) => (x.caseId === c.caseId ? { ...x, priority: e.target.value } : x)))
                      }
                    >
                      <option value="CRITICAL">CRITICAL</option>
                      <option value="HIGH">HIGH</option>
                      <option value="MODERATE">MODERATE</option>
                    </select>
                  </td>
                  <td>{c.admittedAt}</td>
                  <td><StatusBadge status={c.status === 'ACTIVE' ? 'PENDING' : 'COMPLETED'} /></td>
                  <td style={{ display: 'flex', gap: '0.4rem' }}>
                    <select
                      className="input"
                      style={{ maxWidth: 130, padding: '0.25rem 0.4rem' }}
                      value={c.status}
                      onChange={(e) =>
                        setCases((prev) => prev.map((x) => (x.caseId === c.caseId ? { ...x, status: e.target.value } : x)))
                      }
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="STABILIZED">STABILIZED</option>
                      <option value="DISCHARGED">DISCHARGED</option>
                    </select>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setCases((prev) => prev.filter((x) => x.caseId !== c.caseId))}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {cases.length === 0 && (
                <tr><td colSpan="8" className="muted">No emergency cases logged.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SuperintendentOTView({ doctors, patients }) {
  const [ots, setOts] = useState(() => {
    const saved = localStorage.getItem('hms_superintendent_ot_v2');
    return saved ? JSON.parse(saved) : [];
  });
  const [newTheatre, setNewTheatre] = useState('');
  const [newDept, setNewDept] = useState('');

  const [selectedOT, setSelectedOT] = useState('');
  const [patientId, setPatientId] = useState('');
  const [surgeon, setSurgeon] = useState('');
  const [timeSlot, setTimeSlot] = useState('');

  useEffect(() => {
    localStorage.setItem('hms_superintendent_ot_v2', JSON.stringify(ots));
  }, [ots]);

  const handleAddOT = (e) => {
    e.preventDefault();
    const tName = newTheatre.trim().toUpperCase();
    if (!tName || !newDept.trim()) return;
    if (ots.some((o) => o.theatre === tName)) return;
    setOts((prev) => [
      ...prev,
      { theatre: tName, department: newDept.trim(), status: 'AVAILABLE', surgeryId: '', patientId: '', surgeon: '', scheduledTime: '' },
    ]);
    setNewTheatre('');
    setNewDept('');
  };

  const handleSchedule = (e) => {
    e.preventDefault();
    if (!selectedOT || !patientId || !surgeon || !timeSlot) return;
    setOts((prev) =>
      prev.map((ot) =>
        ot.theatre === selectedOT
          ? {
              ...ot,
              status: 'OCCUPIED',
              surgeryId: `SURG-${Date.now().toString().slice(-4)}`,
              patientId,
              surgeon,
              scheduledTime: timeSlot,
            }
          : ot
      )
    );
    setSelectedOT('');
    setTimeSlot('');
  };

  const handleStatusChange = (theatre, nextStatus) => {
    setOts((prev) =>
      prev.map((ot) =>
        ot.theatre === theatre
          ? {
              ...ot,
              status: nextStatus,
              surgeryId: nextStatus === 'OCCUPIED' ? ot.surgeryId : '',
              patientId: nextStatus === 'OCCUPIED' ? ot.patientId : '',
              surgeon: nextStatus === 'OCCUPIED' ? ot.surgeon : '',
              scheduledTime: nextStatus === 'OCCUPIED' ? ot.scheduledTime : '',
            }
          : ot
      )
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="grid-stats">
        <StatCard label="Total Theatres" value={ots.length} icon={Scissors} />
        <StatCard label="Available OTs" value={ots.filter((o) => o.status === 'AVAILABLE').length} icon={Scissors} />
        <StatCard label="Occupied OTs" value={ots.filter((o) => o.status === 'OCCUPIED').length} icon={Scissors} />
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Add Operation Theatre</h3>
        <form onSubmit={handleAddOT} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <input className="input" style={{ maxWidth: 160 }} placeholder="Theatre (e.g. OT-1)" value={newTheatre} onChange={(e) => setNewTheatre(e.target.value)} required />
          <input className="input" style={{ maxWidth: 200 }} placeholder="Department" value={newDept} onChange={(e) => setNewDept(e.target.value)} required />
          <button type="submit" className="btn btn-primary"><Plus size={15} /> Add Theatre</button>
        </form>
      </div>

      {ots.length > 0 && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Schedule Surgery</h3>
          <form onSubmit={handleSchedule} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <select className="input" style={{ maxWidth: 170 }} value={selectedOT} onChange={(e) => setSelectedOT(e.target.value)} required>
              <option value="">Select Available OT</option>
              {ots.filter((o) => o.status === 'AVAILABLE').map((o) => (
                <option key={o.theatre} value={o.theatre}>{o.theatre} ({o.department})</option>
              ))}
            </select>
            <select className="input" style={{ maxWidth: 210 }} value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
              <option value="">Select Patient</option>
              {patients.map((p) => (
                <option key={p.patientId} value={p.patientId}>{p.fullName}</option>
              ))}
            </select>
            <select className="input" style={{ maxWidth: 210 }} value={surgeon} onChange={(e) => setSurgeon(e.target.value)} required>
              <option value="">Select Surgeon</option>
              {doctors.map((d) => (
                <option key={d.doctorId} value={d.fullName}>{d.fullName}</option>
              ))}
            </select>
            <input className="input" style={{ maxWidth: 190 }} placeholder="Date & Time (e.g. Today 15:00)" value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} required />
            <button type="submit" className="btn btn-primary">Schedule Surgery</button>
          </form>
        </div>
      )}

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Operation Theatre Schedule ({ots.length})</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Theatre</th>
                <th>Department</th>
                <th>Surgery ID</th>
                <th>Patient</th>
                <th>Surgeon</th>
                <th>Time</th>
                <th>Status</th>
                <th>Modify</th>
              </tr>
            </thead>
            <tbody>
              {ots.map((ot) => (
                <tr key={ot.theatre}>
                  <td><strong>{ot.theatre}</strong></td>
                  <td>{ot.department}</td>
                  <td>{ot.surgeryId || '—'}</td>
                  <td>{ot.patientId || '—'}</td>
                  <td>{ot.surgeon || '—'}</td>
                  <td>{ot.scheduledTime || '—'}</td>
                  <td><StatusBadge status={ot.status === 'AVAILABLE' ? 'CONFIRMED' : ot.status === 'OCCUPIED' ? 'PENDING' : 'CANCELLED'} /></td>
                  <td style={{ display: 'flex', gap: '0.4rem' }}>
                    {ot.status === 'OCCUPIED' ? (
                      <button type="button" className="btn btn-outline" onClick={() => handleStatusChange(ot.theatre, 'AVAILABLE')}>
                        Complete / Free
                      </button>
                    ) : (
                      <select
                        className="input"
                        style={{ maxWidth: 145, padding: '0.25rem 0.4rem' }}
                        value={ot.status}
                        onChange={(e) => handleStatusChange(ot.theatre, e.target.value)}
                      >
                        <option value="AVAILABLE">AVAILABLE</option>
                        <option value="MAINTENANCE">MAINTENANCE</option>
                      </select>
                    )}
                    <button type="button" className="btn btn-outline" onClick={() => setOts((prev) => prev.filter((o) => o.theatre !== ot.theatre))}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {ots.length === 0 && (
                <tr><td colSpan="8" className="muted">No operation theatres configured yet. Add one above.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function SuperintendentPharmacyView() {
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem('hms_superintendent_pharmacy_v2');
    return saved ? JSON.parse(saved) : [];
  });
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [stock, setStock] = useState('');
  const [minLevel, setMinLevel] = useState('50');
  const [expiry, setExpiry] = useState('');

  useEffect(() => {
    localStorage.setItem('hms_superintendent_pharmacy_v2', JSON.stringify(items));
  }, [items]);

  const handleAddMedicine = (e) => {
    e.preventDefault();
    const medCode = code.trim().toUpperCase();
    if (!medCode || !name.trim()) return;
    if (items.some((i) => i.code === medCode)) return;
    setItems((prev) => [
      ...prev,
      {
        code: medCode,
        name: name.trim(),
        category: category.trim() || 'General',
        stock: Number(stock || 0),
        minLevel: Number(minLevel || 20),
        expiry: expiry || '—',
      },
    ]);
    setCode('');
    setName('');
    setCategory('');
    setStock('');
    setExpiry('');
  };

  const adjustStock = (medCode, delta) => {
    setItems((prev) =>
      prev.map((i) => (i.code === medCode ? { ...i, stock: Math.max(0, Number(i.stock) + delta) } : i))
    );
  };

  const lowStock = items.filter((i) => i.stock > 0 && i.stock <= i.minLevel).length;
  const outOfStock = items.filter((i) => i.stock === 0).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="grid-stats">
        <StatCard label="Total Medicines" value={items.length} icon={Pill} />
        <StatCard label="Low Stock Alerts" value={lowStock} icon={Pill} />
        <StatCard label="Out of Stock" value={outOfStock} icon={Pill} />
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Add Medicine to Inventory</h3>
        <form onSubmit={handleAddMedicine} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <input className="input" style={{ maxWidth: 130 }} placeholder="Code (MED-101)" value={code} onChange={(e) => setCode(e.target.value)} required />
          <input className="input" style={{ maxWidth: 200 }} placeholder="Medicine Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <input className="input" style={{ maxWidth: 150 }} placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} />
          <input className="input" type="number" min="0" style={{ maxWidth: 110 }} placeholder="Stock" value={stock} onChange={(e) => setStock(e.target.value)} required />
          <input className="input" type="number" min="0" style={{ maxWidth: 110 }} placeholder="Min Level" value={minLevel} onChange={(e) => setMinLevel(e.target.value)} />
          <input className="input" type="date" style={{ maxWidth: 160 }} value={expiry} onChange={(e) => setExpiry(e.target.value)} />
          <button type="submit" className="btn btn-primary"><Plus size={15} /> Add Medicine</button>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Pharmacy Inventory ({items.length})</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Medicine Name</th>
                <th>Category</th>
                <th>Available Stock</th>
                <th>Min Threshold</th>
                <th>Expiry Date</th>
                <th>Stock Status</th>
                <th>Modify</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.code}>
                  <td><code>{item.code}</code></td>
                  <td><strong>{item.name}</strong></td>
                  <td>{item.category}</td>
                  <td>{item.stock}</td>
                  <td>{item.minLevel}</td>
                  <td>{item.expiry}</td>
                  <td>
                    <StatusBadge
                      status={item.stock === 0 ? 'CANCELLED' : item.stock <= item.minLevel ? 'PENDING' : 'CONFIRMED'}
                    />
                  </td>
                  <td style={{ display: 'flex', gap: '0.35rem' }}>
                    <button type="button" className="btn btn-outline" onClick={() => adjustStock(item.code, 10)}>+10</button>
                    <button type="button" className="btn btn-outline" onClick={() => adjustStock(item.code, -10)}>-10</button>
                    <button type="button" className="btn btn-outline" onClick={() => setItems((prev) => prev.filter((i) => i.code !== item.code))}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan="8" className="muted">No medicines added yet. Add inventory above.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
