import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles, BookOpenCheck, Lightbulb, BarChart3, ThumbsUp, MapPin, Calendar } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, EmptyState, Modal, SkeletonGrid, statusTone } from '../../components/ui/Primitives';
import { CozyModuleBanner } from '../../components/ui/BrandAssets';

export function EventsPage() {
  const qc = useQueryClient();
  const [cat, setCat] = useState('ALL');
  const { data, isLoading } = useQuery({
    queryKey: ['events'],
    queryFn: () => apiRequest('/community/events'),
  });

  const regMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/community/events/${id}/register`, { method: 'POST' }),
    onSuccess: (res: any) => {
      toast.success(res.registered ? 'Registered for event!' : 'Registration cancelled');
      qc.invalidateQueries({ queryKey: ['events'] });
    },
    onError: (err: any) => toast.error('Registration error', err.message),
  });

  const events = (data?.events ?? []).filter((e: any) => cat === 'ALL' || e.category === cat);

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="berry"
        eyebrow="Campus Spirit"
        title="Events & Activities"
        description="Join friendly sports cups, cultural evenings, and cozy peer-learning circles across hostel blocks."
        icon={<Sparkles className="h-6 w-6" />}
      />
      <div className="flex flex-wrap gap-1.5">
        {['ALL', 'SPORTS', 'CULTURAL', 'PEER_LEARNING', 'COMMUNITY'].map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              cat === c ? 'bg-charcoal text-white' : 'border border-border bg-white text-muted'
            }`}
          >
            {c.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : events.length === 0 ? (
        <EmptyState icon={<Sparkles className="h-6 w-6" />} title="No upcoming events" description="Check back soon for new campus activities." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {events.map((ev: any) => (
            <Card key={ev.id} hover className="p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <Badge tone="accent">{ev.category.replace(/_/g, ' ')}</Badge>
                  <span className="text-xs font-semibold text-muted tabular-nums">
                    {ev.registrationCount}/{ev.capacity} registered
                  </span>
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-charcoal">{ev.title}</h3>
                <p className="mt-1.5 text-sm text-muted">{ev.description}</p>
                <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted">
                  <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {new Date(ev.startTime).toLocaleString()}</span>
                  <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {ev.location}</span>
                </div>
              </div>
              <div className="mt-5 pt-4 border-t border-border flex justify-end">
                <Button
                  size="sm"
                  variant={ev.registeredByMe ? 'secondary' : 'primary'}
                  onClick={() => regMutation.mutate(ev.id)}
                >
                  {ev.registeredByMe ? 'Cancel Registration' : 'RSVP Now'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudyPartnerPage() {
  const qc = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [subjects, setSubjects] = useState('');
  const [learningInterests, setLearningInterests] = useState('');
  const [studyMethod, setStudyMethod] = useState('PROBLEM_SOLVING');
  const [helpPreferences, setHelpPreferences] = useState('');
  const [availability, setAvailability] = useState('');
  const [isOptedIn, setIsOptedIn] = useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ['study-partners'],
    queryFn: () => apiRequest('/community/study-partners'),
  });

  useEffect(() => {
    if (data?.myProfile) {
      setSubjects(data.myProfile.subjects);
      setLearningInterests(data.myProfile.learningInterests);
      setStudyMethod(data.myProfile.studyMethod);
      setHelpPreferences(data.myProfile.helpPreferences);
      setAvailability(data.myProfile.availability);
      setIsOptedIn(data.myProfile.isOptedIn);
    }
  }, [data?.myProfile]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiRequest('/community/study-partners/me', {
        method: 'PUT',
        json: { subjects, learningInterests, studyMethod, helpPreferences, availability, isOptedIn },
      }),
    onSuccess: () => {
      toast.success('Study Partner profile updated');
      setEditOpen(false);
      qc.invalidateQueries({ queryKey: ['study-partners'] });
    },
    onError: (err: any) => toast.error('Save failed', err.message),
  });

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="ocean"
        eyebrow="Peer Learning"
        title="Study Partner Discovery"
        description="Find cozy co-study buddies by subject, study vibe, and evening availability — strictly opt-in."
        icon={<BookOpenCheck className="h-6 w-6" />}
        actions={<Button onClick={() => setEditOpen(true)}>My Study Profile</Button>}
      />

      <div className="rounded-2xl border border-border bg-white px-4 py-3 text-xs text-muted">
        {data?.privacyNote || 'Only voluntarily opted-in academic interests are shared; room numbers and emails remain private.'}
      </div>

      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : (data?.peers ?? []).length === 0 ? (
        <EmptyState icon={<BookOpenCheck className="h-6 w-6" />} title="No opted-in study partners yet" description="Opt in via 'My Study Profile' to appear here." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.peers.map((p: any) => (
            <Card key={p.id} hover className="p-5">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-white"
                  style={{ backgroundColor: p.user?.avatarColor || '#FF7138' }}
                >
                  {p.user?.fullName?.charAt(0)}
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-charcoal">{p.user?.fullName}</h3>
                  <p className="text-xs text-muted">
                    {p.user?.studentProfile?.department} · Year {p.user?.studentProfile?.yearOfStudy}
                  </p>
                </div>
              </div>
              <div className="mt-4 space-y-2 text-xs">
                <div>
                  <span className="font-semibold text-charcoal">Subjects: </span>
                  <span className="text-muted">{p.subjects}</span>
                </div>
                <div>
                  <span className="font-semibold text-charcoal">Interests: </span>
                  <span className="text-muted">{p.learningInterests}</span>
                </div>
                <div>
                  <span className="font-semibold text-charcoal">Availability: </span>
                  <span className="text-muted">{p.availability}</span>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <Badge tone="accent">{p.studyMethod.replace(/_/g, ' ')}</Badge>
                <Badge tone="neutral">{p.helpPreferences}</Badge>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Study Partner Opt-In Profile">
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input type="checkbox" checked={isOptedIn} onChange={(e) => setIsOptedIn(e.target.checked)} className="accent-[#FF7138]" />
            Opt in to appear in Study Partner directory
          </label>
          <input placeholder="Subjects (comma separated)" value={subjects} onChange={(e) => setSubjects(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <input placeholder="Learning interests" value={learningInterests} onChange={(e) => setLearningInterests(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <select value={studyMethod} onChange={(e) => setStudyMethod(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
            {['SILENT_CO_STUDY', 'GROUP_DISCUSSION', 'PROBLEM_SOLVING', 'PEER_TUTORING'].map((m) => (
              <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>
            ))}
          </select>
          <input placeholder="How can you help / what help do you need?" value={helpPreferences} onChange={(e) => setHelpPreferences(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <input placeholder="Availability (e.g. Weekdays 19:00-22:00)" value={availability} onChange={(e) => setAvailability(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={() => saveMutation.mutate()}>Save Profile</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function SuggestionsPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('HOSTEL');
  const [description, setDescription] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['suggestions'],
    queryFn: () => apiRequest('/community/suggestions'),
  });

  const voteMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/community/suggestions/${id}/vote`, { method: 'POST' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['suggestions'] }),
  });

  const createMutation = useMutation({
    mutationFn: () => apiRequest('/community/suggestions', { method: 'POST', json: { title, category, description } }),
    onSuccess: () => {
      toast.success('Suggestion submitted');
      setOpen(false);
      setTitle('');
      setDescription('');
      qc.invalidateQueries({ queryKey: ['suggestions'] });
    },
  });

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="amber"
        eyebrow="Resident Voice"
        title="Student Suggestions"
        description="Share thoughtful ideas to make hostel life even warmer, and upvote community favorites."
        icon={<Lightbulb className="h-6 w-6" />}
        actions={<Button onClick={() => setOpen(true)}>Submit Idea</Button>}
      />

      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : (data?.suggestions ?? []).length === 0 ? (
        <EmptyState icon={<Lightbulb className="h-6 w-6" />} title="No suggestions yet" description="Share your first idea for campus living." />
      ) : (
        <div className="space-y-3">
          {data.suggestions.map((s: any) => (
            <Card key={s.id} className="p-5 flex items-start gap-4">
              <button
                onClick={() => voteMutation.mutate(s.id)}
                className={`flex flex-col items-center rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  s.votedByMe ? 'border-accent bg-[#FFF1EB] text-accent' : 'border-border bg-ivory text-charcoal hover:bg-sand'
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5 mb-1" />
                <span className="tabular-nums">{s.voteCount}</span>
              </button>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={statusTone(s.status)}>{s.status.replace(/_/g, ' ')}</Badge>
                  <span className="text-xs text-muted">{s.category}</span>
                </div>
                <h3 className="mt-1.5 font-display text-base font-bold text-charcoal">{s.title}</h3>
                <p className="mt-1 text-sm text-muted">{s.description}</p>
                {s.adminResponse && (
                  <div className="mt-3 rounded-xl bg-ivory px-3.5 py-2 text-xs text-charcoal">
                    <span className="font-semibold text-accent">Admin response: </span>
                    {s.adminResponse}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Submit Improvement Suggestion">
        <div className="space-y-3">
          <input placeholder="Suggestion title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
            {['HOSTEL', 'MESS', 'SUSTAINABILITY', 'SPORTS', 'ACADEMIC'].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <textarea rows={3} placeholder="Explain the benefit and implementation idea..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-border p-3 text-sm" />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button disabled={title.length < 4 || description.length < 6} onClick={() => createMutation.mutate()}>Submit</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function PollsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['polls'],
    queryFn: () => apiRequest('/community/polls'),
  });

  const voteMutation = useMutation({
    mutationFn: ({ pollId, optionIndex }: { pollId: string; optionIndex: number }) =>
      apiRequest(`/community/polls/${pollId}/vote`, { method: 'POST', json: { optionIndex } }),
    onSuccess: () => {
      toast.success('Vote recorded');
      qc.invalidateQueries({ queryKey: ['polls'] });
    },
  });

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="sunrise"
        eyebrow="Community Decisions"
        title="Hostel & Mess Polls"
        description="Cast your vote on Sunday special menus, lounge hours, and block community priorities."
        icon={<BarChart3 className="h-6 w-6" />}
      />

      {isLoading ? (
        <SkeletonGrid count={2} />
      ) : (data?.polls ?? []).length === 0 ? (
        <EmptyState icon={<BarChart3 className="h-6 w-6" />} title="No active polls" description="Administrators will post new polls here." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {data.polls.map((p: any) => (
            <Card key={p.id} className="p-6">
              <div className="flex items-center justify-between mb-2">
                <Badge tone="accent">{p.category}</Badge>
                <span className="text-xs text-muted tabular-nums">{p.totalVotes} votes</span>
              </div>
              <h3 className="font-display text-base font-bold text-charcoal">{p.question}</h3>
              <div className="mt-4 space-y-2.5">
                {p.options.map((opt: string, idx: number) => {
                  const count = p.counts[idx] ?? 0;
                  const pct = p.totalVotes > 0 ? Math.round((count / p.totalVotes) * 100) : 0;
                  const selected = p.myVote === idx;
                  return (
                    <button
                      key={opt}
                      onClick={() => voteMutation.mutate({ pollId: p.id, optionIndex: idx })}
                      className={`w-full text-left rounded-xl border p-3 transition ${
                        selected ? 'border-accent bg-[#FFF1EB]/60' : 'border-border bg-ivory/40 hover:bg-sand/50'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-charcoal">
                        <span>{opt}</span>
                        <span className="tabular-nums">{pct}% ({count})</span>
                      </div>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-border overflow-hidden">
                        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
