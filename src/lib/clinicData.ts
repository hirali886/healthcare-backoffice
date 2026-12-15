export type RecordStatus = "Active" | "Follow-up" | "Discharged" | "Archived";
export type Department = "Cardiology" | "Orthopedics" | "Dermatology" | "Pediatrics" | "Diagnostics";

export interface PatientRecord {
  id: string;
  mrn: string;
  patientName: string;
  age: number;
  phone: string;
  department: Department;
  doctor: string;
  lastVisit: string;
  status: RecordStatus;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  targetCount: number;
  targetIds: string[];
  details: string;
}

const DEPARTMENTS: Department[] = ["Cardiology", "Orthopedics", "Dermatology", "Pediatrics", "Diagnostics"];
const DOCTORS: Record<Department, string> = {
  Cardiology: "Dr. Meera Desai",
  Orthopedics: "Dr. Rohan Patel",
  Dermatology: "Dr. Kavita Shah",
  Pediatrics: "Dr. Aarav Joshi",
  Diagnostics: "Dr. Nidhi Trivedi",
};
const NAMES = [
  "Aarohi Mehta", "Devansh Shah", "Priya Patel", "Karan Desai", "Neha Joshi",
  "Riddhi Trivedi", "Yash Parekh", "Ananya Dave", "Harshil Modi", "Sneha Bhatt",
  "Dhruv Amin", "Tanvi Chokshi", "Manav Vora", "Ishita Pandya", "Rohan Thakkar",
  "Krisha Rawal", "Parth Solanki", "Pooja Nair", "Siddharth Rao", "Diya Kapoor",
  "Vivaan Malhotra", "Jhanvi Sharma", "Aryan Verma", "Mira Kulkarni", "Kabir Menon",
  "Riya Sengupta", "Nikhil Iyer", "Aditi Banerjee", "Varun Hegde", "Nandini Pillai",
  "Tushar Chawla", "Shruti Gupta", "Pranav Kulkarni", "Anjali Deshmukh", "Kunal Bhardwaj",
  "Sakshi Tiwari", "Omkar Jadhav", "Meghana Shetty", "Samarth Naik", "Khushi Dubey",
  "Raghav Saxena", "Bhavna Chaturvedi", "Gaurav Mishra", "Payal Soni", "Akshay Rathod",
  "Sonal Chauhan", "Deepak Yadav", "Swati Jha", "Hemant Choudhary", "Komal Gill"
];
const STATUSES: RecordStatus[] = ["Active", "Follow-up", "Discharged", "Archived"];

interface ClinicStore {
  records: PatientRecord[];
  auditLog: AuditEntry[];
}

const globalForClinic = globalThis as unknown as { __clinicStore?: ClinicStore };

function createInitialStore(): ClinicStore {
  const records: PatientRecord[] = NAMES.map((name, idx) => {
    const dept = DEPARTMENTS[idx % DEPARTMENTS.length];
    const day = String((idx % 27) + 1).padStart(2, "0");
    const month = idx < 25 ? "11" : "12";
    return {
      id: `rec-${String(idx + 1).padStart(3, "0")}`,
      mrn: `AHD-CLN-${String(1001 + idx)}`,
      patientName: name,
      age: 22 + ((idx * 3) % 48),
      phone: `+91 98250 ${String(10000 + idx * 137).slice(0, 5)}`,
      department: dept,
      doctor: DOCTORS[dept],
      lastVisit: `2026-${month}-${day}`,
      status: STATUSES[idx % STATUSES.length],
    };
  });

  const auditLog: AuditEntry[] = [
    {
      id: "aud-101",
      timestamp: "2026-12-14T09:15:00.000Z",
      actor: "Front Desk Admin (Ahmedabad)",
      action: "SYSTEM_SEED",
      targetCount: records.length,
      targetIds: ["rec-001", "rec-002"],
      details: "Loaded initial 50 multi-specialty clinic patient records for Ahmedabad chain.",
    },
  ];

  return { records, auditLog };
}

export function getClinicStore(): ClinicStore {
  if (!globalForClinic.__clinicStore) {
    globalForClinic.__clinicStore = createInitialStore();
  }
  return globalForClinic.__clinicStore;
}
