'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { copyToClipboard } from '@/lib/clipboard'
import { cn } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { FiBriefcase, FiFileText, FiMail, FiSearch, FiPlus, FiCheck, FiX, FiCopy, FiEdit2, FiLoader, FiTrendingUp, FiAward, FiTarget, FiChevronRight, FiAlertCircle, FiCheckCircle, FiStar, FiActivity, FiZap, FiUploadCloud, FiTrash2 } from 'react-icons/fi'

// ─── Agent IDs ───────────────────────────────────────────────────
const COVER_LETTER_AGENT_ID = '6999f6dff6d0f69291ed8c4d'
const RESUME_OPTIMIZER_AGENT_ID = '6999f6df793564beb34c2477'
const GMAIL_TRACKER_AGENT_ID = '6999f6e0cd190bcddb6426e9'

// ─── Types ───────────────────────────────────────────────────────
interface Application {
  id: string
  company: string
  role: string
  status: 'Applied' | 'Interview' | 'Offer' | 'Rejected'
  date: string
  platform: string
  notes: string
  recipient?: string
  emailSubject?: string
}

interface CoverLetterResult {
  cover_letter: string
  keywords_matched: string[]
  suggestions: string[]
  tone_analysis: string
}

interface ResumeResult {
  optimized_resume: string
  ats_score: number
  keywords_added: string[]
  keywords_missing: string[]
  suggestions: { section: string; suggestion: string }[]
  summary: string
}

interface GmailScanResult {
  applications_detected: {
    company: string
    role: string
    date_sent: string
    recipient: string
    confidence: string
    email_subject: string
  }[]
  total_emails_scanned: number
  scan_summary: string
}

// ─── Sample Data ─────────────────────────────────────────────────
const SAMPLE_APPLICATIONS: Application[] = [
  { id: 's1', company: 'Stripe', role: 'Senior Frontend Engineer', status: 'Interview', date: '2026-02-15', platform: 'LinkedIn', notes: 'Phone screen scheduled', recipient: 'hr@stripe.com', emailSubject: 'Application: Senior Frontend Engineer' },
  { id: 's2', company: 'Vercel', role: 'Full Stack Developer', status: 'Applied', date: '2026-02-12', platform: 'Company Website', notes: 'Applied through referral', recipient: 'careers@vercel.com', emailSubject: 'Full Stack Developer Application' },
  { id: 's3', company: 'Notion', role: 'Product Engineer', status: 'Offer', date: '2026-02-08', platform: 'LinkedIn', notes: 'Offer received, negotiating salary', recipient: 'talent@notion.so', emailSubject: 'Application - Product Engineer' },
  { id: 's4', company: 'Figma', role: 'Design Engineer', status: 'Rejected', date: '2026-02-05', platform: 'AngelList', notes: 'Position filled internally', recipient: 'jobs@figma.com', emailSubject: 'Design Engineer Role' },
  { id: 's5', company: 'Linear', role: 'Software Engineer', status: 'Applied', date: '2026-02-18', platform: 'Company Website', notes: '', recipient: 'hiring@linear.app', emailSubject: 'Software Engineer Application' },
]

const SAMPLE_COVER_LETTER: CoverLetterResult = {
  cover_letter: "Dear Hiring Manager,\n\nI am writing to express my strong interest in the Senior Frontend Engineer position at Stripe. With over 5 years of experience building high-performance web applications and a deep understanding of modern JavaScript frameworks, I am confident in my ability to contribute meaningfully to your team.\n\n**Technical Expertise**\nMy experience includes building scalable React applications, implementing complex state management with TypeScript, and optimizing performance for millions of users. At my current role, I led the migration of our frontend architecture to Next.js, resulting in a 40% improvement in page load times.\n\n**Why Stripe**\nI am particularly drawn to Stripe's mission of increasing the GDP of the internet. Your commitment to developer experience and elegant API design resonates with my passion for creating intuitive user interfaces.\n\nI look forward to discussing how my skills and experience align with your team's goals.\n\nBest regards,\nAlex Chen",
  keywords_matched: ['React', 'TypeScript', 'Next.js', 'performance optimization', 'scalable applications', 'state management'],
  suggestions: ['Consider adding specific metrics about team leadership', 'Mention experience with payment systems if applicable', 'Add a line about collaborative work with design teams'],
  tone_analysis: 'Professional and confident with appropriate enthusiasm. The letter effectively balances technical competence with cultural fit. The tone is formal without being stiff, which aligns well with modern tech company expectations.'
}

const SAMPLE_RESUME: ResumeResult = {
  optimized_resume: "# Alex Chen\n**Senior Frontend Engineer**\n\n## Summary\nResults-driven Frontend Engineer with 5+ years of experience building high-performance, accessible web applications. Expertise in React, TypeScript, and Next.js with a proven track record of improving user experiences and system performance.\n\n## Experience\n\n### Lead Frontend Engineer | TechCorp\n*2023 - Present*\n- Led frontend architecture migration to Next.js, improving page load times by 40%\n- Implemented comprehensive testing strategy achieving 95% code coverage\n- Mentored team of 4 junior developers\n\n### Frontend Developer | StartupXYZ\n*2021 - 2023*\n- Built React component library used across 3 product lines\n- Reduced bundle size by 35% through code splitting and lazy loading\n- Integrated GraphQL APIs with Apollo Client\n\n## Skills\nReact, TypeScript, Next.js, GraphQL, Tailwind CSS, Node.js, AWS, CI/CD, Agile",
  ats_score: 87,
  keywords_added: ['CI/CD', 'Agile', 'code coverage', 'mentoring', 'component library', 'GraphQL'],
  keywords_missing: ['Kubernetes', 'Docker', 'system design', 'microservices'],
  suggestions: [
    { section: 'Summary', suggestion: 'Add quantifiable achievements and mention specific industry experience' },
    { section: 'Experience', suggestion: 'Include more metrics and business impact for each role' },
    { section: 'Skills', suggestion: 'Add Docker and Kubernetes if you have experience with containerization' },
    { section: 'Education', suggestion: 'Consider adding relevant certifications like AWS Cloud Practitioner' }
  ],
  summary: 'Your resume has been optimized with improved keyword density and ATS-friendly formatting. The overall score improved from 62 to 87. Key improvements include better action verbs, quantified achievements, and strategic keyword placement.'
}

// ─── Markdown Renderer ──────────────────────────────────────────
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ─── Error Boundary ──────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Stat Card ───────────────────────────────────────────────────
function StatCard({ label, value, icon, accentColor }: { label: string; value: number; icon: React.ReactNode; accentColor: string }) {
  return (
    <Card className="relative overflow-hidden backdrop-blur-[16px] bg-card/75 shadow-md">
      <div className={cn('absolute left-0 top-0 bottom-0 w-1', accentColor)} />
      <CardContent className="p-5 pl-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className="text-3xl font-semibold tracking-tight mt-1">{value}</p>
          </div>
          <div className="p-3 rounded-xl bg-muted/60">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── ATS Score Ring ──────────────────────────────────────────────
function ATSScoreRing({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 54
  const offset = circumference - (score / 100) * circumference
  const color = score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444'

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="140" height="140" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="54" fill="none" stroke="hsl(var(--border))" strokeWidth="8" />
        <circle cx="60" cy="60" r="54" fill="none" stroke={color} strokeWidth="8" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" transform="rotate(-90 60 60)" className="transition-all duration-1000" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tracking-tight">{score}</span>
        <span className="text-xs text-muted-foreground font-medium">ATS Score</span>
      </div>
    </div>
  )
}

// ─── Application Row ─────────────────────────────────────────────
function ApplicationRow({ app, onStatusChange, onDelete }: { app: Application; onStatusChange: (id: string, status: Application['status']) => void; onDelete: (id: string) => void }) {
  const statusColors: Record<Application['status'], string> = {
    Applied: 'bg-blue-100 text-blue-700 border-blue-200',
    Interview: 'bg-amber-100 text-amber-700 border-amber-200',
    Offer: 'bg-green-100 text-green-700 border-green-200',
    Rejected: 'bg-red-100 text-red-700 border-red-200',
  }

  return (
    <div className="flex items-center gap-4 px-4 py-3 hover:bg-accent/50 transition-colors rounded-lg group">
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate tracking-tight">{app.company}</p>
        <p className="text-xs text-muted-foreground truncate">{app.role}</p>
      </div>
      <div className="hidden md:block flex-shrink-0">
        <Select value={app.status} onValueChange={(val) => onStatusChange(app.id, val as Application['status'])}>
          <SelectTrigger className={cn('h-7 text-xs w-28 border', statusColors[app.status])}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Applied">Applied</SelectItem>
            <SelectItem value="Interview">Interview</SelectItem>
            <SelectItem value="Offer">Offer</SelectItem>
            <SelectItem value="Rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="hidden sm:block text-xs text-muted-foreground flex-shrink-0 w-24 text-right">{app.date}</div>
      <div className="hidden lg:block text-xs text-muted-foreground flex-shrink-0 w-24 truncate">{app.platform}</div>
      <button onClick={() => onDelete(app.id)} className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive p-1 flex-shrink-0" aria-label="Delete application">
        <FiX className="w-4 h-4" />
      </button>
    </div>
  )
}

// ─── Agent Status Bar ────────────────────────────────────────────
function AgentStatusBar({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: COVER_LETTER_AGENT_ID, name: 'Cover Letter', purpose: 'Generates tailored cover letters' },
    { id: RESUME_OPTIMIZER_AGENT_ID, name: 'Resume Optimizer', purpose: 'Optimizes resumes for ATS' },
    { id: GMAIL_TRACKER_AGENT_ID, name: 'Gmail Tracker', purpose: 'Scans emails for applications' },
  ]

  return (
    <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
      <CardHeader className="py-3 px-4">
        <div className="flex items-center gap-2">
          <FiActivity className="w-4 h-4 text-muted-foreground" />
          <CardTitle className="text-sm font-medium">AI Agents</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="px-4 pb-3 pt-0">
        <div className="space-y-2">
          {agents.map((agent) => (
            <div key={agent.id} className="flex items-center gap-2">
              <div className={cn('w-2 h-2 rounded-full flex-shrink-0 transition-colors', activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30')} />
              <div className="flex-1 min-w-0">
                <span className="text-xs font-medium">{agent.name}</span>
                <span className="text-xs text-muted-foreground ml-1 hidden sm:inline">- {agent.purpose}</span>
              </div>
              {activeAgentId === agent.id && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">Active</Badge>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Main Page ───────────────────────────────────────────────────
export default function Page() {
  // Global state
  const [applications, setApplications] = useState<Application[]>([])
  const [sampleMode, setSampleMode] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [activeTab, setActiveTab] = useState('dashboard')

  // Dashboard state
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [showAddModal, setShowAddModal] = useState(false)
  const [addForm, setAddForm] = useState({ company: '', role: '', platform: '', date: '', status: 'Applied' as Application['status'], notes: '' })
  const [addSuccess, setAddSuccess] = useState('')

  // Cover letter state
  const [clForm, setClForm] = useState({ jobDescription: '', companyName: '', roleTitle: '', highlights: '' })
  const [clResult, setCLResult] = useState<CoverLetterResult | null>(null)
  const [clLoading, setCLLoading] = useState(false)
  const [clError, setCLError] = useState('')
  const [clCopied, setCLCopied] = useState(false)

  // Resume state
  const [resumeForm, setResumeForm] = useState({ resume: '', jobDescription: '' })
  const [resumeResult, setResumeResult] = useState<ResumeResult | null>(null)
  const [resumeLoading, setResumeLoading] = useState(false)
  const [resumeError, setResumeError] = useState('')
  const [resumeCopied, setResumeCopied] = useState(false)
  const [resumeInputMode, setResumeInputMode] = useState<'paste' | 'upload'>('upload')
  const [resumeFile, setResumeFile] = useState<File | null>(null)
  const [resumeFileReading, setResumeFileReading] = useState(false)
  const [resumeDragActive, setResumeDragActive] = useState(false)

  // Gmail tracker state
  const [gmailLoading, setGmailLoading] = useState(false)
  const [gmailResult, setGmailResult] = useState<GmailScanResult | null>(null)
  const [gmailError, setGmailError] = useState('')
  const [selectedDetected, setSelectedDetected] = useState<Set<number>>(new Set())
  const [gmailImported, setGmailImported] = useState(false)

  // Load applications from localStorage on mount
  useEffect(() => {
    setMounted(true)
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('jobpilot_applications')
        if (stored) {
          const parsed = JSON.parse(stored)
          if (Array.isArray(parsed)) {
            setApplications(parsed)
          }
        }
      } catch {
        // ignore parse errors
      }
    }
  }, [])

  // Persist applications to localStorage
  useEffect(() => {
    if (mounted && typeof window !== 'undefined') {
      localStorage.setItem('jobpilot_applications', JSON.stringify(applications))
    }
  }, [applications, mounted])

  const displayedApps = sampleMode && applications.length === 0 ? SAMPLE_APPLICATIONS : applications

  const filteredApps = displayedApps.filter((app) => {
    const matchesSearch = searchQuery === '' ||
      app.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.role.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || app.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const statCounts = {
    applied: displayedApps.filter((a) => a.status === 'Applied').length,
    interview: displayedApps.filter((a) => a.status === 'Interview').length,
    offer: displayedApps.filter((a) => a.status === 'Offer').length,
    rejected: displayedApps.filter((a) => a.status === 'Rejected').length,
  }

  // ─── Handlers ────────────────────────────────────────────────
  const handleStatusChange = useCallback((id: string, status: Application['status']) => {
    setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)))
  }, [])

  const handleDeleteApp = useCallback((id: string) => {
    setApplications((prev) => prev.filter((a) => a.id !== id))
  }, [])

  const handleAddApp = useCallback(() => {
    if (!addForm.company || !addForm.role) return
    const newApp: Application = {
      id: `app_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      company: addForm.company,
      role: addForm.role,
      platform: addForm.platform || 'Direct',
      date: addForm.date || new Date().toISOString().split('T')[0],
      status: addForm.status,
      notes: addForm.notes,
    }
    setApplications((prev) => [newApp, ...prev])
    setAddForm({ company: '', role: '', platform: '', date: '', status: 'Applied', notes: '' })
    setShowAddModal(false)
    setAddSuccess('Application added successfully!')
    setTimeout(() => setAddSuccess(''), 3000)
  }, [addForm])

  const handleGenerateCoverLetter = useCallback(async () => {
    if (!clForm.jobDescription || !clForm.companyName || !clForm.roleTitle) {
      setCLError('Please fill in Company Name, Role Title, and Job Description.')
      return
    }
    setCLLoading(true)
    setCLError('')
    setCLResult(null)
    setActiveAgentId(COVER_LETTER_AGENT_ID)

    const prompt = `Generate a professional cover letter for the following:\nCompany: ${clForm.companyName}\nRole: ${clForm.roleTitle}\nJob Description: ${clForm.jobDescription}\nPersonal Highlights: ${clForm.highlights || 'Not provided'}`

    try {
      const result = await callAIAgent(prompt, COVER_LETTER_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result
        setCLResult({
          cover_letter: data?.cover_letter ?? '',
          keywords_matched: Array.isArray(data?.keywords_matched) ? data.keywords_matched : [],
          suggestions: Array.isArray(data?.suggestions) ? data.suggestions : [],
          tone_analysis: data?.tone_analysis ?? '',
        })
      } else {
        setCLError(result?.error ?? 'Failed to generate cover letter. Please try again.')
      }
    } catch {
      setCLError('An unexpected error occurred. Please try again.')
    } finally {
      setCLLoading(false)
      setActiveAgentId(null)
    }
  }, [clForm])

  const handleOptimizeResume = useCallback(async () => {
    if (!resumeForm.resume || !resumeForm.jobDescription) {
      setResumeError('Please provide both your resume and the target job description.')
      return
    }
    setResumeLoading(true)
    setResumeError('')
    setResumeResult(null)
    setActiveAgentId(RESUME_OPTIMIZER_AGENT_ID)

    const prompt = `Optimize the following resume for the target job description:\n\nCURRENT RESUME:\n${resumeForm.resume}\n\nTARGET JOB DESCRIPTION:\n${resumeForm.jobDescription}`

    try {
      const result = await callAIAgent(prompt, RESUME_OPTIMIZER_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result
        setResumeResult({
          optimized_resume: data?.optimized_resume ?? '',
          ats_score: typeof data?.ats_score === 'number' ? data.ats_score : 0,
          keywords_added: Array.isArray(data?.keywords_added) ? data.keywords_added : [],
          keywords_missing: Array.isArray(data?.keywords_missing) ? data.keywords_missing : [],
          suggestions: Array.isArray(data?.suggestions) ? data.suggestions : [],
          summary: data?.summary ?? '',
        })
      } else {
        setResumeError(result?.error ?? 'Failed to optimize resume. Please try again.')
      }
    } catch {
      setResumeError('An unexpected error occurred. Please try again.')
    } finally {
      setResumeLoading(false)
      setActiveAgentId(null)
    }
  }, [resumeForm])

  const handleResumeFileSelect = useCallback(async (file: File) => {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
    ]
    const maxSize = 10 * 1024 * 1024 // 10MB

    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(pdf|doc|docx|txt)$/i)) {
      setResumeError('Unsupported file type. Please upload a PDF, DOC, DOCX, or TXT file.')
      return
    }
    if (file.size > maxSize) {
      setResumeError('File is too large. Maximum size is 10MB.')
      return
    }

    setResumeFile(file)
    setResumeError('')
    setResumeFileReading(true)

    try {
      if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
        const text = await file.text()
        setResumeForm((prev) => ({ ...prev, resume: text }))
      } else {
        // For PDF/DOC/DOCX, read as text attempt or notify user
        // We'll extract what we can; the agent will handle the content
        const text = await file.text().catch(() => '')
        if (text && text.length > 50 && !text.includes('\u0000')) {
          setResumeForm((prev) => ({ ...prev, resume: text }))
        } else {
          // Binary file - read as base64 and send the filename context
          const reader = new FileReader()
          reader.onload = () => {
            const content = reader.result as string
            // Extract readable text portions from the content
            const cleanText = content
              .replace(/[^\x20-\x7E\n\r\t]/g, ' ')
              .replace(/\s{3,}/g, '\n')
              .trim()
            if (cleanText.length > 50) {
              setResumeForm((prev) => ({ ...prev, resume: cleanText }))
            } else {
              setResumeForm((prev) => ({
                ...prev,
                resume: `[Resume uploaded: ${file.name}]\n\nNote: The file content could not be fully extracted as text. Please consider pasting the resume text directly for better results.`,
              }))
            }
            setResumeFileReading(false)
          }
          reader.onerror = () => {
            setResumeError('Failed to read the file. Please try again or paste the text manually.')
            setResumeFileReading(false)
          }
          reader.readAsText(file)
          return
        }
      }
    } catch {
      setResumeError('Failed to read the file. Please try pasting the text instead.')
    } finally {
      setResumeFileReading(false)
    }
  }, [])

  const handleResumeDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setResumeDragActive(false)
    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      handleResumeFileSelect(files[0])
    }
  }, [handleResumeFileSelect])

  const handleResumeDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setResumeDragActive(true)
  }, [])

  const handleResumeDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setResumeDragActive(false)
  }, [])

  const handleRemoveResumeFile = useCallback(() => {
    setResumeFile(null)
    setResumeForm((prev) => ({ ...prev, resume: '' }))
  }, [])

  const handleScanGmail = useCallback(async () => {
    setGmailLoading(true)
    setGmailError('')
    setGmailResult(null)
    setSelectedDetected(new Set())
    setGmailImported(false)
    setActiveAgentId(GMAIL_TRACKER_AGENT_ID)

    const prompt = 'Scan my sent Gmail emails to find job application submissions. Look for application-related emails sent recently. Identify company name, role, date, and recipient for each application found.'

    try {
      const result = await callAIAgent(prompt, GMAIL_TRACKER_AGENT_ID)
      if (result.success) {
        const data = result?.response?.result
        const apps = Array.isArray(data?.applications_detected) ? data.applications_detected : []
        setGmailResult({
          applications_detected: apps,
          total_emails_scanned: typeof data?.total_emails_scanned === 'number' ? data.total_emails_scanned : 0,
          scan_summary: data?.scan_summary ?? '',
        })
        const indices = new Set<number>()
        apps.forEach((_: unknown, i: number) => indices.add(i))
        setSelectedDetected(indices)
      } else {
        setGmailError(result?.error ?? 'Failed to scan Gmail. Please try again.')
      }
    } catch {
      setGmailError('An unexpected error occurred. Please try again.')
    } finally {
      setGmailLoading(false)
      setActiveAgentId(null)
    }
  }, [])

  const handleImportDetected = useCallback(() => {
    if (!gmailResult) return
    const detected = gmailResult.applications_detected
    const newApps: Application[] = []
    selectedDetected.forEach((idx) => {
      const det = detected[idx]
      if (det) {
        newApps.push({
          id: `gmail_${Date.now()}_${idx}`,
          company: det.company ?? 'Unknown',
          role: det.role ?? 'Unknown',
          status: 'Applied',
          date: det.date_sent ?? new Date().toISOString().split('T')[0],
          platform: 'Gmail',
          notes: `Confidence: ${det.confidence ?? 'unknown'}`,
          recipient: det.recipient,
          emailSubject: det.email_subject,
        })
      }
    })
    setApplications((prev) => [...newApps, ...prev])
    setGmailImported(true)
  }, [gmailResult, selectedDetected])

  const handleCopyCoverLetter = useCallback(async () => {
    const text = clResult?.cover_letter ?? (sampleMode ? SAMPLE_COVER_LETTER.cover_letter : '')
    if (text) {
      await copyToClipboard(text)
      setCLCopied(true)
      setTimeout(() => setCLCopied(false), 2000)
    }
  }, [clResult, sampleMode])

  const handleCopyResume = useCallback(async () => {
    const text = resumeResult?.optimized_resume ?? (sampleMode ? SAMPLE_RESUME.optimized_resume : '')
    if (text) {
      await copyToClipboard(text)
      setResumeCopied(true)
      setTimeout(() => setResumeCopied(false), 2000)
    }
  }, [resumeResult, sampleMode])

  // Determine displayed results based on sample mode
  const displayedCL = clResult ?? (sampleMode ? SAMPLE_COVER_LETTER : null)
  const displayedResume = resumeResult ?? (sampleMode ? SAMPLE_RESUME : null)

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Skeleton className="w-10 h-10 rounded-xl" />
          <Skeleton className="h-4 w-24 rounded" />
        </div>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans tracking-tight leading-relaxed">
        {/* ─── Top Navigation ─────────────────────────────────── */}
        <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-[16px]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-14">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                  <FiTarget className="w-4 h-4 text-primary-foreground" />
                </div>
                <h1 className="text-lg font-semibold tracking-tight">JobPilot</h1>
              </div>
              <div className="flex items-center gap-3">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none">Sample Data</Label>
                <Switch id="sample-toggle" checked={sampleMode} onCheckedChange={setSampleMode} />
              </div>
            </div>
          </div>
        </header>

        {/* ─── Main Content ───────────────────────────────────── */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="h-11 p-1 bg-muted/60 backdrop-blur-[16px] w-full sm:w-auto grid grid-cols-4 sm:inline-flex">
              <TabsTrigger value="dashboard" className="gap-1.5 text-xs sm:text-sm data-[state=active]:shadow-md">
                <FiBriefcase className="w-4 h-4" />
                <span className="hidden sm:inline">Dashboard</span>
              </TabsTrigger>
              <TabsTrigger value="cover-letter" className="gap-1.5 text-xs sm:text-sm data-[state=active]:shadow-md">
                <FiFileText className="w-4 h-4" />
                <span className="hidden sm:inline">Cover Letter</span>
              </TabsTrigger>
              <TabsTrigger value="resume" className="gap-1.5 text-xs sm:text-sm data-[state=active]:shadow-md">
                <FiTrendingUp className="w-4 h-4" />
                <span className="hidden sm:inline">Resume</span>
              </TabsTrigger>
              <TabsTrigger value="tracker" className="gap-1.5 text-xs sm:text-sm data-[state=active]:shadow-md">
                <FiMail className="w-4 h-4" />
                <span className="hidden sm:inline">Tracker</span>
              </TabsTrigger>
            </TabsList>

            {/* ═══════════════════════════════════════════════════ */}
            {/* TAB 1: DASHBOARD                                   */}
            {/* ═══════════════════════════════════════════════════ */}
            <TabsContent value="dashboard" className="space-y-6">
              {/* Stat cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard label="Applied" value={statCounts.applied} icon={<FiBriefcase className="w-5 h-5 text-blue-500" />} accentColor="bg-blue-500" />
                <StatCard label="Interviews" value={statCounts.interview} icon={<FiStar className="w-5 h-5 text-amber-500" />} accentColor="bg-amber-500" />
                <StatCard label="Offers" value={statCounts.offer} icon={<FiAward className="w-5 h-5 text-green-500" />} accentColor="bg-green-500" />
                <StatCard label="Rejected" value={statCounts.rejected} icon={<FiX className="w-5 h-5 text-red-500" />} accentColor="bg-red-500" />
              </div>

              {addSuccess && (
                <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-2">
                  <FiCheckCircle className="w-4 h-4 flex-shrink-0" />
                  {addSuccess}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left: Applications table */}
                <div className="lg:col-span-2">
                  <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <CardTitle className="text-base font-semibold tracking-tight">Applications</CardTitle>
                        <div className="flex items-center gap-2">
                          <div className="relative flex-1 sm:flex-none">
                            <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                            <Input placeholder="Search..." className="h-8 pl-8 text-xs w-full sm:w-44" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                          </div>
                          <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="h-8 text-xs w-28">
                              <SelectValue placeholder="All" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="all">All</SelectItem>
                              <SelectItem value="Applied">Applied</SelectItem>
                              <SelectItem value="Interview">Interview</SelectItem>
                              <SelectItem value="Offer">Offer</SelectItem>
                              <SelectItem value="Rejected">Rejected</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      {/* Table header */}
                      <div className="flex items-center gap-4 px-4 py-2 text-xs font-medium text-muted-foreground border-b border-border">
                        <div className="flex-1">Company / Role</div>
                        <div className="hidden md:block w-28">Status</div>
                        <div className="hidden sm:block w-24 text-right">Date</div>
                        <div className="hidden lg:block w-24">Platform</div>
                        <div className="w-6" />
                      </div>

                      <ScrollArea className="h-[320px]">
                        {filteredApps.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-12 text-center">
                            <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mb-3">
                              <FiBriefcase className="w-5 h-5 text-muted-foreground" />
                            </div>
                            <p className="text-sm font-medium text-muted-foreground">No applications yet</p>
                            <p className="text-xs text-muted-foreground mt-1 max-w-[240px]">Add applications manually or scan your Gmail to get started.</p>
                            <Button size="sm" className="mt-4 gap-1.5" onClick={() => setShowAddModal(true)}>
                              <FiPlus className="w-3.5 h-3.5" />
                              Add Application
                            </Button>
                          </div>
                        ) : (
                          <div className="divide-y divide-border/50">
                            {filteredApps.map((app) => (
                              <ApplicationRow key={app.id} app={app} onStatusChange={handleStatusChange} onDelete={handleDeleteApp} />
                            ))}
                          </div>
                        )}
                      </ScrollArea>
                    </CardContent>
                    <CardFooter className="border-t border-border pt-3">
                      <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => setShowAddModal(true)}>
                        <FiPlus className="w-3.5 h-3.5" />
                        Add Manually
                      </Button>
                    </CardFooter>
                  </Card>
                </div>

                {/* Right: Quick actions + activity */}
                <div className="space-y-4">
                  <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-semibold tracking-tight">Quick Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 pt-0">
                      <Button variant="outline" className="w-full justify-start gap-2 text-xs h-9" onClick={() => setActiveTab('cover-letter')}>
                        <FiFileText className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
                        New Cover Letter
                        <FiChevronRight className="w-3.5 h-3.5 ml-auto text-muted-foreground" />
                      </Button>
                      <Button variant="outline" className="w-full justify-start gap-2 text-xs h-9" onClick={() => setActiveTab('resume')}>
                        <FiTrendingUp className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                        Optimize Resume
                        <FiChevronRight className="w-3.5 h-3.5 ml-auto text-muted-foreground" />
                      </Button>
                      <Button variant="outline" className="w-full justify-start gap-2 text-xs h-9" onClick={() => setActiveTab('tracker')}>
                        <FiMail className="w-3.5 h-3.5 text-purple-500 flex-shrink-0" />
                        Scan Gmail
                        <FiChevronRight className="w-3.5 h-3.5 ml-auto text-muted-foreground" />
                      </Button>
                    </CardContent>
                  </Card>

                  {/* Recent Activity Feed */}
                  <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-semibold tracking-tight">Recent Activity</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0">
                      {displayedApps.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-4 text-center">No recent activity to show.</p>
                      ) : (
                        <div className="space-y-3">
                          {displayedApps.slice(0, 4).map((app) => {
                            const statusIcon = app.status === 'Offer'
                              ? <FiAward className="w-3.5 h-3.5 text-green-500 flex-shrink-0" />
                              : app.status === 'Interview'
                              ? <FiStar className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                              : app.status === 'Rejected'
                              ? <FiX className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                              : <FiCheckCircle className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
                            return (
                              <div key={app.id} className="flex items-start gap-2.5">
                                <div className="mt-0.5">{statusIcon}</div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-medium truncate">{app.status} at {app.company}</p>
                                  <p className="text-[11px] text-muted-foreground truncate">{app.role} - {app.date}</p>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <AgentStatusBar activeAgentId={activeAgentId} />
                </div>
              </div>
            </TabsContent>

            {/* ═══════════════════════════════════════════════════ */}
            {/* TAB 2: COVER LETTER                                */}
            {/* ═══════════════════════════════════════════════════ */}
            <TabsContent value="cover-letter" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left: Input form */}
                <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                  <CardHeader>
                    <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
                      <FiEdit2 className="w-4 h-4 text-blue-500" />
                      Cover Letter Generator
                    </CardTitle>
                    <CardDescription className="text-xs leading-relaxed">Provide the job details and your highlights to generate a tailored cover letter.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="cl-company" className="text-xs font-medium">Company Name *</Label>
                      <Input id="cl-company" placeholder="e.g. Stripe" value={clForm.companyName} onChange={(e) => setClForm((prev) => ({ ...prev, companyName: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cl-role" className="text-xs font-medium">Role Title *</Label>
                      <Input id="cl-role" placeholder="e.g. Senior Frontend Engineer" value={clForm.roleTitle} onChange={(e) => setClForm((prev) => ({ ...prev, roleTitle: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cl-jd" className="text-xs font-medium">Job Description *</Label>
                      <Textarea id="cl-jd" placeholder="Paste the full job description here..." rows={6} value={clForm.jobDescription} onChange={(e) => setClForm((prev) => ({ ...prev, jobDescription: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="cl-highlights" className="text-xs font-medium">Personal Highlights</Label>
                      <Textarea id="cl-highlights" placeholder="Key achievements, skills, or experiences you want to emphasize..." rows={3} value={clForm.highlights} onChange={(e) => setClForm((prev) => ({ ...prev, highlights: e.target.value }))} />
                    </div>

                    {clError && (
                      <div className="flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                        <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                        <span className="text-xs">{clError}</span>
                      </div>
                    )}

                    <Button className="w-full gap-2" onClick={handleGenerateCoverLetter} disabled={clLoading}>
                      {clLoading ? (
                        <>
                          <FiLoader className="w-4 h-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <FiZap className="w-4 h-4" />
                          Generate Cover Letter
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>

                {/* Right: Output */}
                <div className="space-y-4">
                  <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-semibold tracking-tight">Generated Letter</CardTitle>
                        {displayedCL && (
                          <Button size="sm" variant="outline" className="gap-1.5 text-xs h-7" onClick={handleCopyCoverLetter}>
                            {clCopied ? <FiCheck className="w-3.5 h-3.5 text-green-500" /> : <FiCopy className="w-3.5 h-3.5" />}
                            {clCopied ? 'Copied' : 'Copy'}
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      {clLoading ? (
                        <div className="space-y-3">
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-5/6" />
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-2/3" />
                          <Skeleton className="h-4 w-full" />
                          <Skeleton className="h-4 w-4/5" />
                        </div>
                      ) : displayedCL ? (
                        <ScrollArea className="h-[300px]">
                          <div className="pr-4">
                            {renderMarkdown(displayedCL.cover_letter)}
                          </div>
                        </ScrollArea>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                          <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mb-3">
                            <FiFileText className="w-5 h-5 text-muted-foreground" />
                          </div>
                          <p className="text-sm text-muted-foreground">Your generated cover letter will appear here.</p>
                          <p className="text-xs text-muted-foreground mt-1">Fill in the form and click Generate.</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Keywords, Suggestions, Tone */}
                  {displayedCL && (
                    <>
                      {Array.isArray(displayedCL.keywords_matched) && displayedCL.keywords_matched.length > 0 && (
                        <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-semibold tracking-tight flex items-center gap-2">
                              <FiTarget className="w-3.5 h-3.5 text-green-500" />
                              Keywords Matched
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <div className="flex flex-wrap gap-1.5">
                              {displayedCL.keywords_matched.map((kw, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">{kw}</Badge>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {Array.isArray(displayedCL.suggestions) && displayedCL.suggestions.length > 0 && (
                        <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-semibold tracking-tight flex items-center gap-2">
                              <FiAlertCircle className="w-3.5 h-3.5 text-amber-500" />
                              Suggestions
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <ul className="space-y-1.5">
                              {displayedCL.suggestions.map((s, i) => (
                                <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                                  <FiChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0 text-amber-500" />
                                  <span>{s}</span>
                                </li>
                              ))}
                            </ul>
                          </CardContent>
                        </Card>
                      )}

                      {displayedCL.tone_analysis && (
                        <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-semibold tracking-tight flex items-center gap-2">
                              <FiActivity className="w-3.5 h-3.5 text-purple-500" />
                              Tone Analysis
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-0">
                            <p className="text-xs text-muted-foreground leading-relaxed">{displayedCL.tone_analysis}</p>
                          </CardContent>
                        </Card>
                      )}
                    </>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* ═══════════════════════════════════════════════════ */}
            {/* TAB 3: RESUME OPTIMIZER                            */}
            {/* ═══════════════════════════════════════════════════ */}
            <TabsContent value="resume" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left: Input */}
                <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                  <CardHeader>
                    <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
                      <FiTrendingUp className="w-4 h-4 text-green-500" />
                      Resume Optimizer
                    </CardTitle>
                    <CardDescription className="text-xs leading-relaxed">Upload your resume or paste it as text, along with the target job description.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Resume Input Mode Toggle */}
                    <div className="space-y-2">
                      <Label className="text-xs font-medium">Current Resume *</Label>
                      <div className="flex items-center rounded-lg bg-muted/60 p-0.5 w-fit">
                        <button
                          type="button"
                          onClick={() => setResumeInputMode('upload')}
                          className={cn(
                            'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all',
                            resumeInputMode === 'upload'
                              ? 'bg-background shadow-sm text-foreground'
                              : 'text-muted-foreground hover:text-foreground'
                          )}
                        >
                          <FiUploadCloud className="w-3.5 h-3.5" />
                          Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setResumeInputMode('paste')}
                          className={cn(
                            'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all',
                            resumeInputMode === 'paste'
                              ? 'bg-background shadow-sm text-foreground'
                              : 'text-muted-foreground hover:text-foreground'
                          )}
                        >
                          <FiEdit2 className="w-3.5 h-3.5" />
                          Paste Text
                        </button>
                      </div>
                    </div>

                    {/* Upload Mode */}
                    {resumeInputMode === 'upload' && (
                      <div className="space-y-3">
                        {!resumeFile ? (
                          <div
                            onDrop={handleResumeDrop}
                            onDragOver={handleResumeDragOver}
                            onDragLeave={handleResumeDragLeave}
                            className={cn(
                              'relative border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer',
                              resumeDragActive
                                ? 'border-primary bg-primary/5 scale-[1.01]'
                                : 'border-border hover:border-primary/50 hover:bg-accent/30'
                            )}
                            onClick={() => {
                              const input = document.createElement('input')
                              input.type = 'file'
                              input.accept = '.pdf,.doc,.docx,.txt'
                              input.onchange = (e) => {
                                const target = e.target as HTMLInputElement
                                if (target.files && target.files.length > 0) {
                                  handleResumeFileSelect(target.files[0])
                                }
                              }
                              input.click()
                            }}
                          >
                            <div className="flex flex-col items-center gap-3">
                              {resumeFileReading ? (
                                <FiLoader className="w-8 h-8 text-primary animate-spin" />
                              ) : (
                                <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
                                  <FiUploadCloud className="w-6 h-6 text-muted-foreground" />
                                </div>
                              )}
                              <div>
                                <p className="text-sm font-medium">
                                  {resumeFileReading ? 'Reading file...' : 'Drop your resume here or click to browse'}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  Supports PDF, DOC, DOCX, and TXT files (max 10MB)
                                </p>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="border border-border rounded-xl p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg bg-green-50 border border-green-200 flex items-center justify-center flex-shrink-0">
                                <FiFileText className="w-5 h-5 text-green-600" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{resumeFile.name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {(resumeFile.size / 1024).toFixed(1)} KB
                                  {resumeForm.resume && !resumeForm.resume.startsWith('[Resume uploaded') && (
                                    <span className="ml-2 text-green-600">-- Text extracted</span>
                                  )}
                                </p>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleRemoveResumeFile()
                                }}
                                className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors flex-shrink-0"
                                aria-label="Remove file"
                              >
                                <FiTrash2 className="w-4 h-4" />
                              </button>
                            </div>
                            {resumeForm.resume && !resumeForm.resume.startsWith('[Resume uploaded') && (
                              <div className="mt-3 pt-3 border-t border-border">
                                <p className="text-xs font-medium text-muted-foreground mb-1.5">Extracted Content Preview:</p>
                                <div className="bg-muted/40 rounded-lg p-3 max-h-32 overflow-y-auto">
                                  <p className="text-xs text-muted-foreground whitespace-pre-wrap line-clamp-6">
                                    {resumeForm.resume.slice(0, 500)}{resumeForm.resume.length > 500 ? '...' : ''}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Paste Mode */}
                    {resumeInputMode === 'paste' && (
                      <div className="space-y-1.5">
                        <Textarea
                          id="resume-text"
                          placeholder="Paste your current resume text here..."
                          rows={8}
                          value={resumeForm.resume}
                          onChange={(e) => setResumeForm((prev) => ({ ...prev, resume: e.target.value }))}
                        />
                        {resumeForm.resume && (
                          <p className="text-[11px] text-muted-foreground text-right">{resumeForm.resume.length} characters</p>
                        )}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="resume-jd" className="text-xs font-medium">Target Job Description *</Label>
                      <Textarea id="resume-jd" placeholder="Paste the job description you want to optimize for..." rows={6} value={resumeForm.jobDescription} onChange={(e) => setResumeForm((prev) => ({ ...prev, jobDescription: e.target.value }))} />
                    </div>

                    {resumeError && (
                      <div className="flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                        <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                        <span className="text-xs">{resumeError}</span>
                      </div>
                    )}

                    <Button className="w-full gap-2" onClick={handleOptimizeResume} disabled={resumeLoading || resumeFileReading}>
                      {resumeLoading ? (
                        <>
                          <FiLoader className="w-4 h-4 animate-spin" />
                          Optimizing...
                        </>
                      ) : (
                        <>
                          <FiZap className="w-4 h-4" />
                          Optimize Resume
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>

                {/* Right: Results */}
                <div className="space-y-4">
                  {/* ATS Score + Summary */}
                  {(displayedResume || resumeLoading) && (
                    <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                      <CardContent className="p-6">
                        {resumeLoading ? (
                          <div className="flex flex-col items-center gap-4 py-4">
                            <Skeleton className="w-[140px] h-[140px] rounded-full" />
                            <Skeleton className="h-4 w-2/3" />
                            <Skeleton className="h-3 w-full" />
                          </div>
                        ) : displayedResume ? (
                          <div className="flex flex-col items-center gap-4">
                            <ATSScoreRing score={displayedResume.ats_score} />
                            {displayedResume.summary && (
                              <div className="text-center">
                                <p className="text-xs text-muted-foreground leading-relaxed max-w-sm">{displayedResume.summary}</p>
                              </div>
                            )}
                          </div>
                        ) : null}
                      </CardContent>
                    </Card>
                  )}

                  {/* Keywords */}
                  {displayedResume && (
                    <div className="grid grid-cols-2 gap-4">
                      <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-xs font-semibold tracking-tight flex items-center gap-1.5">
                            <FiCheckCircle className="w-3 h-3 text-green-500" />
                            Keywords Added
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="flex flex-wrap gap-1">
                            {Array.isArray(displayedResume.keywords_added) && displayedResume.keywords_added.length > 0 ? (
                              displayedResume.keywords_added.map((kw, i) => (
                                <Badge key={i} variant="secondary" className="text-[10px] bg-green-50 text-green-700 border-green-200">{kw}</Badge>
                              ))
                            ) : (
                              <p className="text-xs text-muted-foreground">None detected</p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-xs font-semibold tracking-tight flex items-center gap-1.5">
                            <FiAlertCircle className="w-3 h-3 text-amber-500" />
                            Still Missing
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="flex flex-wrap gap-1">
                            {Array.isArray(displayedResume.keywords_missing) && displayedResume.keywords_missing.length > 0 ? (
                              displayedResume.keywords_missing.map((kw, i) => (
                                <Badge key={i} variant="outline" className="text-[10px] text-amber-700 border-amber-200">{kw}</Badge>
                              ))
                            ) : (
                              <p className="text-xs text-muted-foreground">All matched</p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {/* Suggestions */}
                  {displayedResume && Array.isArray(displayedResume.suggestions) && displayedResume.suggestions.length > 0 && (
                    <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-semibold tracking-tight">Section Suggestions</CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="space-y-3">
                          {displayedResume.suggestions.map((s, i) => (
                            <div key={i} className="space-y-0.5">
                              <p className="text-xs font-medium">{s?.section ?? 'General'}</p>
                              <p className="text-xs text-muted-foreground leading-relaxed">{s?.suggestion ?? ''}</p>
                              {i < displayedResume.suggestions.length - 1 && <Separator className="mt-2" />}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Optimized Resume */}
                  <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base font-semibold tracking-tight">Optimized Resume</CardTitle>
                        {displayedResume && (
                          <Button size="sm" variant="outline" className="gap-1.5 text-xs h-7" onClick={handleCopyResume}>
                            {resumeCopied ? <FiCheck className="w-3.5 h-3.5 text-green-500" /> : <FiCopy className="w-3.5 h-3.5" />}
                            {resumeCopied ? 'Copied' : 'Copy'}
                          </Button>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      {resumeLoading ? (
                        <div className="space-y-3">
                          <Skeleton className="h-4 w-1/2" />
                          <Skeleton className="h-3 w-full" />
                          <Skeleton className="h-3 w-5/6" />
                          <Skeleton className="h-3 w-full" />
                          <Skeleton className="h-3 w-3/4" />
                          <Skeleton className="h-3 w-full" />
                        </div>
                      ) : displayedResume ? (
                        <ScrollArea className="h-[300px]">
                          <div className="pr-4">
                            {renderMarkdown(displayedResume.optimized_resume)}
                          </div>
                        </ScrollArea>
                      ) : (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                          <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mb-3">
                            <FiTrendingUp className="w-5 h-5 text-muted-foreground" />
                          </div>
                          <p className="text-sm text-muted-foreground">Your optimized resume will appear here.</p>
                          <p className="text-xs text-muted-foreground mt-1">Paste your resume and job description, then click Optimize.</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            {/* ═══════════════════════════════════════════════════ */}
            {/* TAB 4: APPLICATION TRACKER                         */}
            {/* ═══════════════════════════════════════════════════ */}
            <TabsContent value="tracker" className="space-y-6">
              {/* Action bar */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <Button className="gap-2" onClick={handleScanGmail} disabled={gmailLoading}>
                  {gmailLoading ? (
                    <>
                      <FiLoader className="w-4 h-4 animate-spin" />
                      Scanning Gmail...
                    </>
                  ) : (
                    <>
                      <FiMail className="w-4 h-4" />
                      Scan Gmail
                    </>
                  )}
                </Button>
                <Button variant="outline" className="gap-2" onClick={() => setShowAddModal(true)}>
                  <FiPlus className="w-4 h-4" />
                  Add Manually
                </Button>

                {gmailError && (
                  <div className="flex items-center gap-2 text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 flex-1 min-w-0">
                    <FiAlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span className="text-xs truncate">{gmailError}</span>
                  </div>
                )}
              </div>

              {/* Gmail Scan Loading */}
              {gmailLoading && (
                <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                  <CardContent className="p-6">
                    <div className="flex items-center gap-3">
                      <FiLoader className="w-5 h-5 animate-spin text-primary flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium">Scanning your Gmail...</p>
                        <p className="text-xs text-muted-foreground">Looking for job application emails in your sent folder.</p>
                      </div>
                    </div>
                    <div className="mt-4">
                      <Progress value={45} className="h-1.5" />
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Gmail Scan Results */}
              {gmailResult && !gmailImported && (
                <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-base font-semibold tracking-tight">Scan Results</CardTitle>
                        <CardDescription className="text-xs mt-1">
                          Scanned {gmailResult.total_emails_scanned} emails. Found {Array.isArray(gmailResult.applications_detected) ? gmailResult.applications_detected.length : 0} applications.
                        </CardDescription>
                      </div>
                      <Badge variant="secondary" className="text-xs">{selectedDetected.size} selected</Badge>
                    </div>
                    {gmailResult.scan_summary && (
                      <p className="text-xs text-muted-foreground leading-relaxed mt-2">{gmailResult.scan_summary}</p>
                    )}
                  </CardHeader>
                  <CardContent>
                    {Array.isArray(gmailResult.applications_detected) && gmailResult.applications_detected.length > 0 ? (
                      <>
                        <ScrollArea className="h-[280px]">
                          <div className="space-y-2 pr-4">
                            {gmailResult.applications_detected.map((det, idx) => {
                              const isSelected = selectedDetected.has(idx)
                              const confColor = det?.confidence === 'high' ? 'text-green-600 border-green-200' : det?.confidence === 'medium' ? 'text-amber-600 border-amber-200' : 'text-red-600 border-red-200'
                              return (
                                <div key={idx} className={cn('flex items-center gap-3 p-3 rounded-lg border transition-colors cursor-pointer', isSelected ? 'bg-accent/60 border-primary/20' : 'bg-card/50 border-border hover:bg-accent/30')} onClick={() => {
                                  setSelectedDetected((prev) => {
                                    const next = new Set(prev)
                                    if (next.has(idx)) next.delete(idx)
                                    else next.add(idx)
                                    return next
                                  })
                                }}>
                                  <div className={cn('w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors', isSelected ? 'bg-primary border-primary' : 'border-input')}>
                                    {isSelected && <FiCheck className="w-3 h-3 text-primary-foreground" />}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <p className="text-sm font-medium truncate">{det?.company ?? 'Unknown'}</p>
                                      <Badge variant="outline" className={cn('text-[10px] capitalize', confColor)}>
                                        {det?.confidence ?? 'unknown'}
                                      </Badge>
                                    </div>
                                    <p className="text-xs text-muted-foreground truncate">{det?.role ?? 'Unknown Role'}</p>
                                    <div className="flex items-center gap-2 mt-0.5">
                                      {det?.email_subject && <span className="text-[11px] text-muted-foreground truncate">{det.email_subject}</span>}
                                      {det?.date_sent && <span className="text-[11px] text-muted-foreground flex-shrink-0">{det.date_sent}</span>}
                                    </div>
                                    {det?.recipient && <p className="text-[11px] text-muted-foreground truncate mt-0.5">To: {det.recipient}</p>}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </ScrollArea>
                        <div className="flex items-center gap-3 mt-4 pt-4 border-t border-border">
                          <Button className="gap-2" onClick={handleImportDetected} disabled={selectedDetected.size === 0}>
                            <FiCheckCircle className="w-4 h-4" />
                            Import {selectedDetected.size} Application{selectedDetected.size !== 1 ? 's' : ''}
                          </Button>
                          <Button variant="outline" onClick={() => {
                            const apps = Array.isArray(gmailResult?.applications_detected) ? gmailResult.applications_detected : []
                            if (selectedDetected.size === apps.length) {
                              setSelectedDetected(new Set())
                            } else {
                              const indices = new Set<number>()
                              apps.forEach((_: unknown, i: number) => indices.add(i))
                              setSelectedDetected(indices)
                            }
                          }}>
                            {selectedDetected.size === (Array.isArray(gmailResult?.applications_detected) ? gmailResult.applications_detected.length : 0) ? 'Deselect All' : 'Select All'}
                          </Button>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-sm text-muted-foreground">No applications detected in the scan.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {gmailImported && (
                <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-4 py-2">
                  <FiCheckCircle className="w-4 h-4 flex-shrink-0" />
                  Applications imported successfully to your tracker.
                </div>
              )}

              {/* All tracked applications */}
              <Card className="backdrop-blur-[16px] bg-card/75 shadow-md">
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <CardTitle className="text-base font-semibold tracking-tight">Tracked Applications</CardTitle>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1 sm:flex-none">
                        <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                        <Input placeholder="Search..." className="h-8 pl-8 text-xs w-full sm:w-44" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                      </div>
                      <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="h-8 text-xs w-28">
                          <SelectValue placeholder="All" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All</SelectItem>
                          <SelectItem value="Applied">Applied</SelectItem>
                          <SelectItem value="Interview">Interview</SelectItem>
                          <SelectItem value="Offer">Offer</SelectItem>
                          <SelectItem value="Rejected">Rejected</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Table header */}
                  <div className="flex items-center gap-4 px-4 py-2 text-xs font-medium text-muted-foreground border-b border-border">
                    <div className="flex-1">Company / Role</div>
                    <div className="hidden md:block w-28">Status</div>
                    <div className="hidden sm:block w-24 text-right">Date</div>
                    <div className="hidden lg:block w-24">Platform</div>
                    <div className="w-6" />
                  </div>

                  <ScrollArea className="h-[400px]">
                    {filteredApps.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-16 text-center">
                        <div className="w-14 h-14 rounded-xl bg-muted flex items-center justify-center mb-3">
                          <FiMail className="w-6 h-6 text-muted-foreground" />
                        </div>
                        <p className="text-sm font-medium text-muted-foreground">No tracked applications</p>
                        <p className="text-xs text-muted-foreground mt-1 max-w-[280px]">Click &quot;Scan Gmail&quot; to automatically detect applications or add them manually.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-border/50">
                        {filteredApps.map((app) => (
                          <ApplicationRow key={app.id} app={app} onStatusChange={handleStatusChange} onDelete={handleDeleteApp} />
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>

              {/* Agent status at bottom of tracker */}
              <AgentStatusBar activeAgentId={activeAgentId} />
            </TabsContent>
          </Tabs>
        </main>

        {/* ─── Add Application Modal ──────────────────────────── */}
        <Dialog open={showAddModal} onOpenChange={setShowAddModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-semibold tracking-tight">Add Application</DialogTitle>
              <DialogDescription className="text-xs">Track a new job application manually.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="add-company" className="text-xs font-medium">Company *</Label>
                <Input id="add-company" placeholder="e.g. Stripe" value={addForm.company} onChange={(e) => setAddForm((prev) => ({ ...prev, company: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="add-role" className="text-xs font-medium">Role *</Label>
                <Input id="add-role" placeholder="e.g. Senior Frontend Engineer" value={addForm.role} onChange={(e) => setAddForm((prev) => ({ ...prev, role: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="add-platform" className="text-xs font-medium">Platform</Label>
                  <Input id="add-platform" placeholder="e.g. LinkedIn" value={addForm.platform} onChange={(e) => setAddForm((prev) => ({ ...prev, platform: e.target.value }))} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="add-date" className="text-xs font-medium">Date</Label>
                  <Input id="add-date" type="date" value={addForm.date} onChange={(e) => setAddForm((prev) => ({ ...prev, date: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="add-status" className="text-xs font-medium">Status</Label>
                <Select value={addForm.status} onValueChange={(val) => setAddForm((prev) => ({ ...prev, status: val as Application['status'] }))}>
                  <SelectTrigger id="add-status" className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Applied">Applied</SelectItem>
                    <SelectItem value="Interview">Interview</SelectItem>
                    <SelectItem value="Offer">Offer</SelectItem>
                    <SelectItem value="Rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="add-notes" className="text-xs font-medium">Notes</Label>
                <Textarea id="add-notes" placeholder="Any additional notes..." rows={2} value={addForm.notes} onChange={(e) => setAddForm((prev) => ({ ...prev, notes: e.target.value }))} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddModal(false)}>Cancel</Button>
              <Button onClick={handleAddApp} disabled={!addForm.company || !addForm.role} className="gap-1.5">
                <FiPlus className="w-3.5 h-3.5" />
                Add
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ErrorBoundary>
  )
}
