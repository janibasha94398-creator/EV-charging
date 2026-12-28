export const CONNECTOR_TYPES = [
  'Type 2 AC',
  'CCS2',
  'Bharat AC-001',
  'Bharat DC-001',
  'CHAdeMO',
  'GB/T',
  '15A / IEC 60309',
];

export const VEHICLE_TYPES = [
  '2-Wheeler',
  '3-Wheeler',
  '4-Wheeler (Car)',
  'SUV',
  'Commercial EV',
];

export const FACILITY_TYPES = [
  'Residential',
  'Apartment',
  'Shop / Commercial',
  'Office',
  'Hotel / Cafe',
  'Parking Hub',
  'Other',
];

export const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const STATUS_STYLES = {
  // Availability
  available: 'bg-green-50 text-green-700 border border-green-200',
  unavailable: 'bg-red-50 text-red-700 border border-red-200',
  temporarily_closed: 'bg-amber-50 text-amber-700 border border-amber-200',

  // Verification
  verified: 'bg-green-50 text-green-700 border border-green-200',
  approved: 'bg-green-50 text-green-700 border border-green-200',
  pending: 'bg-amber-50 text-amber-700 border border-amber-200',
  rejected: 'bg-red-50 text-red-700 border border-red-200',
  suspended: 'bg-slate-100 text-slate-700 border border-slate-300',

  // Booking
  accepted: 'bg-blue-50 text-blue-700 border border-blue-200',
  confirmed: 'bg-green-50 text-green-700 border border-green-200',
  in_progress: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  completed: 'bg-green-100 text-green-800 border border-green-200',
  cancelled: 'bg-slate-100 text-slate-600 border border-slate-200',

  // Payment
  paid: 'bg-green-50 text-green-700 border border-green-200',
  unpaid: 'bg-amber-50 text-amber-700 border border-amber-200',
  pending_verification: 'bg-blue-50 text-blue-700 border border-blue-200',
  refunded: 'bg-slate-100 text-slate-700 border border-slate-200',

  // Complaint
  open: 'bg-red-50 text-red-700 border border-red-200',
  in_review: 'bg-blue-50 text-blue-700 border border-blue-200',
  resolved: 'bg-green-50 text-green-700 border border-green-200',
  dismissed: 'bg-slate-100 text-slate-600 border border-slate-200',
};
