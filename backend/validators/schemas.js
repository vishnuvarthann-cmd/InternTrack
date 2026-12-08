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
  signatory_name: z.string().max(120).optional(),
  signatory_title: z.string().max(120).optional()
});

const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  phone: z.string().trim().max(30).optional().nullable()
});

const updatePasswordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required'),
  new_password: z.string().min(8, 'New password must be at least 8 characters').max(128)
});

const updateStudentSchema = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  email: z.string().email().max(180).optional(),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(6).max(128).optional(),
  college: z.string().trim().min(2).max(180).optional(),
  department: z.string().trim().min(2).max(120).optional(),
  graduation_year: z.coerce.number().int().min(2020).max(2035).optional(),
  skills: z.string().max(500).optional(),
  account_status: z.enum(['active', 'inactive', 'suspended']).optional(),
  mentor_id: z.string().optional().nullable(),
  batch_id: z.string().optional().nullable(),
  status: z.enum(['onboarding', 'active', 'pending_completion', 'completed', 'terminated']).optional()
});

const updateMentorSchema = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  email: z.string().email().max(180).optional(),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(6).max(128).optional(),
  department: z.string().trim().min(2).max(120).optional(),
  designation: z.string().trim().min(2).max(120).optional(),
  expertise: z.string().trim().min(2).max(300).optional(),
  max_interns: z.coerce.number().int().min(1).max(50).optional(),
  account_status: z.enum(['active', 'inactive', 'suspended']).optional()
});

const updateProgramSchema = programSchema.partial();

const reviewTaskSchema = z.object({
  status: z.enum(['completed', 'revision_required', 'under_review']),
  mentor_feedback: z.string().max(2000).optional().default(''),
  rating: z.coerce.number().int().min(1).max(5).optional().nullable()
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
  certificateIssueSchema,
  updateProfileSchema,
  updatePasswordSchema,
  updateStudentSchema,
  updateMentorSchema,
  updateProgramSchema,
  reviewTaskSchema
};
