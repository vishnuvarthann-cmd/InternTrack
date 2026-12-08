const { z } = require('zod');

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters')
});

const createStudentSchema = z.object({
  full_name: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(5, 'Phone number is required'),
  college: z.string().min(2, 'College name is required'),
  registration_number: z.string().min(2, 'Registration number is required'),
  department: z.string().min(2, 'Department is required'),
  graduation_year: z.coerce.number().int().min(2020).max(2035),
  skills: z.string().optional().default(''),
  program_id: z.string().min(1, 'Internship program is required'),
  batch_id: z.string().optional().nullable(),
  mentor_id: z.string().optional().nullable(),
  joining_date: z.string().min(4, 'Joining date is required'),
  completion_date: z.string().min(4, 'Completion date is required'),
  password: z.string().min(6, 'Initial password must be at least 6 characters').optional().default('Password123!'),
  account_status: z.enum(['active', 'inactive', 'suspended']).optional().default('active')
});

const createMentorSchema = z.object({
  full_name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(5),
  employee_id: z.string().min(2),
  department: z.string().min(2),
  designation: z.string().min(2),
  expertise: z.string().min(2),
  max_interns: z.coerce.number().int().min(1).max(50).default(8),
  bio: z.string().optional().default(''),
  password: z.string().min(6).optional().default('Password123!')
});

const programSchema = z.object({
  title: z.string().min(3),
  domain: z.string().min(2),
  description: z.string().optional().default(''),
  duration_weeks: z.coerce.number().int().min(1).max(104),
  working_days: z.string().default('Mon,Tue,Wed,Thu,Fri'),
  min_attendance_pct: z.coerce.number().min(0).max(100).default(75),
  start_date: z.string().min(4),
  end_date: z.string().min(4),
  status: z.enum(['upcoming', 'active', 'closed']).default('active')
});

const batchSchema = z.object({
  program_id: z.string().min(1),
  name: z.string().min(2),
  batch_code: z.string().min(2),
  start_date: z.string().min(4),
  end_date: z.string().min(4),
  capacity: z.coerce.number().int().min(1).max(500).default(30),
  status: z.enum(['upcoming', 'active', 'completed']).default('active')
});

const attendanceMarkSchema = z.object({
  records: z.array(
    z.object({
      student_internship_id: z.string().min(1),
      attendance_date: z.string().min(4),
      status: z.enum(['present', 'absent', 'leave', 'holiday']),
      remarks: z.string().optional().nullable()
    })
  ).min(1)
});

const leaveRequestSchema = z.object({
  student_internship_id: z.string().min(1),
  start_date: z.string().min(4),
  end_date: z.string().min(4),
  reason: z.string().min(5)
});

const taskSchema = z.object({
  student_internship_id: z.string().min(1),
  title: z.string().min(3),
  description: z.string().min(5),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  due_date: z.string().min(4)
});

const evaluationSchema = z.object({
  student_internship_id: z.string().min(1),
  evaluation_period: z.string().min(2),
  technical_skills: z.coerce.number().min(1).max(10),
  communication: z.coerce.number().min(1).max(10),
  problem_solving: z.coerce.number().min(1).max(10),
  task_completion: z.coerce.number().min(1).max(10),
  professionalism: z.coerce.number().min(1).max(10),
  attendance_score: z.coerce.number().min(1).max(10),
  feedback: z.string().min(5),
  is_published: z.boolean().default(true)
});

const certificateIssueSchema = z.object({
  student_internship_id: z.string().min(1),
  signatory_name: z.string().optional(),
  signatory_title: z.string().optional()
});

module.exports = {
  loginSchema,
  createStudentSchema,
  createMentorSchema,
  programSchema,
  batchSchema,
  attendanceMarkSchema,
  leaveRequestSchema,
  taskSchema,
  evaluationSchema,
  certificateIssueSchema
};
