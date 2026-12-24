const escapeXml = (value) => {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
};

const sanitizeSheetName = (name, usedNames) => {
  let clean = String(name || 'Sheet')
    .replace(/[\\/*?:[\]]/g, '')
    .trim()
    .slice(0, 28);
  if (!clean) clean = 'Sheet';
  let candidate = clean;
  let idx = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    const suffix = `_${idx++}`;
    candidate = `${clean.slice(0, 31 - suffix.length)}${suffix}`;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
};

const buildWorksheetXml = (sheetName, headers, rows) => {
  const headerCells = headers
    .map(
      (h) =>
        `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`
    )
    .join('');

  const dataRows = rows
    .map((row) => {
      const cells = row
        .map((cell) => {
          const isNum = typeof cell === 'number' && Number.isFinite(cell);
          const type = isNum ? 'Number' : 'String';
          return `<Cell><Data ss:Type="${type}">${escapeXml(cell ?? '')}</Data></Cell>`;
        })
        .join('');
      return `<Row>${cells}</Row>`;
    })
    .join('\n');

  const columnsXml = headers.map(() => '<Column ss:AutoFitWidth="1" ss:Width="135"/>').join('');

  return `
  <Worksheet ss:Name="${escapeXml(sheetName)}">
    <Table>
      ${columnsXml}
      <Row>${headerCells}</Row>
      ${dataRows}
    </Table>
  </Worksheet>`;
};

export function exportWorkbookToExcel({ filename = 'hospital-report.xls', sheets = [] }) {
  const usedNames = new Set();
  const worksheetsXml = sheets
    .map((sheet) => {
      const safeName = sanitizeSheetName(sheet.name, usedNames);
      return buildWorksheetXml(safeName, sheet.headers || [], sheet.rows || []);
    })
    .join('\n');

  const workbookXml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:o="urn:schemas-microsoft-com:office:office"
  xmlns:x="urn:schemas-microsoft-com:office:excel"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
      <Font ss:FontName="Calibri" ss:Size="11"/>
    </Style>
    <Style ss:ID="Header">
      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>
      <Interior ss:Color="#0F766E" ss:Pattern="Solid"/>
    </Style>
  </Styles>
  ${worksheetsXml}
</Workbook>`;

  const blob = new Blob([workbookXml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.xls') ? filename : `${filename}.xls`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportRowsToCsv({ filename = 'report.csv', headers = [], rows = [] }) {
  const escapeCsv = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvLines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => r.map(escapeCsv).join(',')),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportDoctorWiseAppointmentsExcel({
  doctors = [],
  appointments = [],
  patientsMap = {},
  selectedDoctorId = '',
}) {
  const targetDoctors = selectedDoctorId
    ? doctors.filter((d) => d.doctorId === selectedDoctorId)
    : doctors;

  const docById = doctors.reduce((acc, doc) => {
    acc[doc.doctorId] = doc;
    return acc;
  }, {});

  const filteredAppointments = selectedDoctorId
    ? appointments.filter((a) => a.doctorId === selectedDoctorId)
    : appointments;

  // Group appointments by doctorId
  const grouped = {};
  filteredAppointments.forEach((appt) => {
    grouped[appt.doctorId] = grouped[appt.doctorId] || [];
    grouped[appt.doctorId].push(appt);
  });

  // Ensure all target doctors appear in summary even if 0 appointments
  const summaryRows = targetDoctors.map((doc) => {
    const list = grouped[doc.doctorId] || [];
    const countBy = (st) => list.filter((a) => a.status === st).length;
    return [
      doc.doctorId,
      doc.fullName,
      doc.specialization || 'General',
      list.length,
      countBy('PENDING'),
      countBy('CONFIRMED'),
      countBy('COMPLETED'),
      countBy('CANCELLED'),
      countBy('REJECTED'),
    ];
  });

  const detailHeaders = [
    'Doctor ID',
    'Doctor Name',
    'Department / Specialization',
    'Appointment ID',
    'Patient ID',
    'Patient Name',
    'Appointment Date',
    'Time Slot',
    'Consultation Type',
    'Reason for Visit',
    'Status',
  ];

  const toDetailRow = (appt) => {
    const doc = docById[appt.doctorId] || {};
    const pat = patientsMap[appt.patientId] || {};
    return [
      appt.doctorId || '',
      doc.fullName || appt.doctorId || '',
      doc.specialization || 'General',
      appt.appointmentId || '',
      appt.patientId || '',
      pat.fullName || appt.patientName || appt.patientId || '',
      appt.appointmentDate || '',
      `${appt.startTime || ''} - ${appt.endTime || ''}`.trim(),
      appt.consultationType || 'In-person',
      appt.reason || '',
      appt.status || '',
    ];
  };

  // Sort all appointments doctor-wise, then by date/time
  const sortedAll = [...filteredAppointments].sort((a, b) => {
    const dNameA = (docById[a.doctorId]?.fullName || a.doctorId || '').toLowerCase();
    const dNameB = (docById[b.doctorId]?.fullName || b.doctorId || '').toLowerCase();
    if (dNameA !== dNameB) return dNameA.localeCompare(dNameB);
    return String(b.appointmentDate || '').localeCompare(String(a.appointmentDate || ''));
  });

  const sheets = [
    {
      name: 'Doctor-Wise Summary',
      headers: [
        'Doctor ID',
        'Doctor Name',
        'Department / Specialization',
        'Total Appointments',
        'Pending',
        'Confirmed',
        'Completed',
        'Cancelled',
        'Rejected',
      ],
      rows: summaryRows,
    },
    {
      name: 'All Appointments',
      headers: detailHeaders,
      rows: sortedAll.map(toDetailRow),
    },
  ];

  // Add individual worksheet per doctor for easy doctor-wise inspection
  targetDoctors.forEach((doc) => {
    const list = (grouped[doc.doctorId] || []).sort((a, b) =>
      String(b.appointmentDate || '').localeCompare(String(a.appointmentDate || ''))
    );
    sheets.push({
      name: doc.fullName || doc.doctorId,
      headers: detailHeaders,
      rows:
        list.length > 0
          ? list.map(toDetailRow)
          : [[doc.doctorId, doc.fullName, doc.specialization || 'General', 'No appointments', '', '', '', '', '', '', '']],
    });
  });

  const dateTag = new Date().toISOString().slice(0, 10);
  const fileLabel = selectedDoctorId ? `appointments-${selectedDoctorId}-${dateTag}.xls` : `doctor-wise-appointments-${dateTag}.xls`;
  exportWorkbookToExcel({ filename: fileLabel, sheets });
}
