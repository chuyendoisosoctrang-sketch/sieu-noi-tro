'use client';

import { useState } from 'react';
import {
  AcademicCapIcon,
  ShieldCheckIcon,
  CheckBadgeIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';
import { authFetch } from '@/lib/client-auth';
import { formatVnd } from '@/lib/domain';

interface QuizQuestion {
  q: string;
  options: string[];
  answer?: number;
}

interface TrainingModuleItem {
  id: string;
  title: string;
  category_name: string;
  description?: string;
  sop_steps?: string[];
  quiz_questions?: QuizQuestion[];
  passing_score: number;
  reward_points: number;
  progress?: { score: number; passed: boolean } | null;
}

interface InsurancePolicyItem {
  policy_number?: string;
  status?: string;
  coverage_accident_vnd?: number;
  coverage_property_vnd?: number;
}

interface InsuranceClaimItem {
  id: string;
  claim_code: string;
  incident_type: string;
  description: string;
  status: string;
  approved_amount: number;
}

interface BookingOption {
  id: string;
  bookingCode: string;
  categoryName: string;
}

interface Props {
  modules: TrainingModuleItem[];
  policy: InsurancePolicyItem | null;
  claims: InsuranceClaimItem[];
  bookings: BookingOption[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}

export default function HelperAcademyAndInsurance({
  modules,
  policy,
  claims,
  bookings,
  onRefresh,
  onToast,
}: Props) {
  const [subTab, setSubTab] = useState<'TRAINING' | 'INSURANCE'>('TRAINING');
  const [activeModule, setActiveModule] = useState<TrainingModuleItem | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  const [claimForm, setClaimForm] = useState({
    bookingId: '',
    incidentType: 'ACCIDENT',
    description: '',
    claimAmount: '1000000',
  });
  const [submittingClaim, setSubmittingClaim] = useState(false);

  const handleSubmitQuiz = async () => {
    if (!activeModule) return;
    const questions = Array.isArray(activeModule.quiz_questions) ? activeModule.quiz_questions : [];
    const orderedAnswers = questions.map((_, i: number) => answers[i] ?? -1);
    if (orderedAnswers.some((a: number) => a < 0)) {
      onToast('Vui lòng trả lời tất cả câu hỏi trước khi nộp bài.');
      return;
    }

    setSubmittingQuiz(true);
    try {
      const res = await authFetch('/api/training', {
        method: 'POST',
        body: JSON.stringify({ moduleId: activeModule.id, answers: orderedAnswers }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || 'Không thể chấm bài');
        return;
      }
      if (data.passed) {
        onToast(`Xuất sắc! Đạt ${data.score}% (${data.correctCount}/${data.totalQuestions}). Đã mở khóa kỹ năng!`);
        setActiveModule(null);
        setAnswers({});
        await onRefresh();
      } else {
        onToast(`Bạn đạt ${data.score}% (cần ${activeModule.passing_score}%). Hãy xem lại quy trình và thi lại!`);
      }
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingClaim(true);
    try {
      const res = await authFetch('/api/insurance', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: claimForm.bookingId || null,
          incidentType: claimForm.incidentType,
          description: claimForm.description,
          claimAmount: parseInt(claimForm.claimAmount || '0', 10) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onToast(data.error || 'Không thể gửi hồ sơ');
        return;
      }
      onToast(`Đã gửi yêu cầu bảo hiểm ${data.claim.claim_code}`);
      setClaimForm({ bookingId: '', incidentType: 'ACCIDENT', description: '', claimAmount: '1000000' });
      await onRefresh();
    } finally {
      setSubmittingClaim(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2 bg-gray-100 p-1 rounded-2xl">
        <button
          onClick={() => setSubTab('TRAINING')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            subTab === 'TRAINING' ? 'bg-white text-green-700 shadow-sm' : 'text-gray-500'
          }`}
        >
          <AcademicCapIcon className="w-4 h-4" />
          Đào tạo Nghiệp vụ
        </button>
        <button
          onClick={() => setSubTab('INSURANCE')}
          className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
            subTab === 'INSURANCE' ? 'bg-white text-green-700 shadow-sm' : 'text-gray-500'
          }`}
        >
          <ShieldCheckIcon className="w-4 h-4" />
          Bảo hiểm SNT Care
        </button>
      </div>

      {subTab === 'TRAINING' && (
        <div className="space-y-3">
          {activeModule ? (
            <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm space-y-4">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2.5 py-0.5 rounded-full">
                    {activeModule.category_name}
                  </span>
                  <h3 className="font-black text-base text-gray-800 mt-1">{activeModule.title}</h3>
                </div>
                <button
                  onClick={() => {
                    setActiveModule(null);
                    setAnswers({});
                  }}
                  className="text-xs font-bold text-gray-500 bg-gray-100 px-3 py-1.5 rounded-xl"
                >
                  Đóng
                </button>
              </div>

              <div className="bg-green-50 border border-green-100 rounded-2xl p-3.5 space-y-1.5">
                <p className="text-xs font-bold text-green-900">Quy trình chuẩn SOP:</p>
                {(Array.isArray(activeModule.sop_steps) ? activeModule.sop_steps : []).map(
                  (stepText: string, i: number) => (
                    <p key={i} className="text-xs text-green-800 leading-relaxed">
                      • {stepText}
                    </p>
                  )
                )}
              </div>

              <div className="space-y-3">
                <p className="text-xs font-bold text-gray-700 uppercase">
                  Bài kiểm tra năng lực (Đạt {activeModule.passing_score}%)
                </p>
                {(Array.isArray(activeModule.quiz_questions) ? activeModule.quiz_questions : []).map(
                  (q: QuizQuestion, qIdx: number) => (
                    <div key={qIdx} className="bg-gray-50 p-3 rounded-2xl border border-gray-100 space-y-2">
                      <p className="text-xs font-bold text-gray-800">
                        Câu {qIdx + 1}: {q.q}
                      </p>
                      <div className="space-y-1.5">
                        {(q.options || []).map((opt: string, optIdx: number) => (
                          <label
                            key={optIdx}
                            className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer ${
                              answers[qIdx] === optIdx
                                ? 'bg-green-50 border-green-500 text-green-900 font-semibold'
                                : 'bg-white border-gray-200 text-gray-700'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`q_${qIdx}`}
                              checked={answers[qIdx] === optIdx}
                              onChange={() => setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                              className="text-green-600"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>

              <button
                onClick={handleSubmitQuiz}
                disabled={submittingQuiz}
                className="w-full py-3.5 bg-green-600 text-white rounded-xl font-bold text-sm shadow hover:bg-green-700 disabled:opacity-50"
              >
                {submittingQuiz ? 'Đang chấm điểm...' : 'Nộp bài kiểm tra'}
              </button>
            </div>
          ) : (
            modules.map((m) => {
              const passed = Boolean(m.progress?.passed);
              return (
                <div
                  key={m.id}
                  className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm space-y-2.5"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                          {m.category_name}
                        </span>
                        {passed ? (
                          <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full flex items-center gap-0.5">
                            <CheckBadgeIcon className="w-3.5 h-3.5" /> Đã đạt ({m.progress?.score ?? 100}%)
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
                            +{m.reward_points} điểm bReward
                          </span>
                        )}
                      </div>
                      <h4 className="font-bold text-sm text-gray-800 mt-1.5">{m.title}</h4>
                      <p className="text-xs text-gray-500 mt-0.5">{m.description}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveModule(m)}
                    className={`w-full py-2.5 rounded-xl font-bold text-xs transition ${
                      passed
                        ? 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        : 'bg-green-600 text-white hover:bg-green-700'
                    }`}
                  >
                    {passed ? 'Xem lại & Ôn tập' : 'Học SOP & Làm bài thi'}
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {subTab === 'INSURANCE' && (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-emerald-600 to-green-800 rounded-3xl p-5 text-white shadow-lg space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-black uppercase tracking-widest bg-white/20 px-2.5 py-1 rounded-full">
                Chứng nhận Bảo hiểm Đối tác
              </span>
              <span className="text-xs font-bold bg-green-400/30 px-2 py-0.5 rounded-full">
                {policy?.status || 'ACTIVE'}
              </span>
            </div>
            <div>
              <p className="text-xs text-green-100">Số hợp đồng</p>
              <p className="font-mono font-black text-lg">{policy?.policy_number || 'SNTCARE-ACTIVE'}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/20 text-xs">
              <div>
                <p className="text-green-100 text-[10px]">Tai nạn lao động</p>
                <p className="font-black text-sm">{formatVnd(policy?.coverage_accident_vnd || 50000000)}</p>
              </div>
              <div>
                <p className="text-green-100 text-[10px]">Rủi ro tài sản</p>
                <p className="font-black text-sm">{formatVnd(policy?.coverage_property_vnd || 20000000)}</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmitClaim} className="bg-white rounded-3xl p-4 border border-gray-100 shadow-sm space-y-3">
            <h4 className="font-bold text-sm text-gray-800 flex items-center gap-1.5">
              <ExclamationTriangleIcon className="w-4 h-4 text-orange-500" />
              Khai báo sự cố & Yêu cầu bảo hiểm
            </h4>
            <select
              value={claimForm.bookingId}
              onChange={(e) => setClaimForm({ ...claimForm, bookingId: e.target.value })}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-gray-50"
            >
              <option value="">-- Chọn ca làm liên quan (nếu có) --</option>
              {bookings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.bookingCode} - {b.categoryName}
                </option>
              ))}
            </select>
            <select
              value={claimForm.incidentType}
              onChange={(e) => setClaimForm({ ...claimForm, incidentType: e.target.value })}
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-gray-50"
            >
              <option value="ACCIDENT">Tai nạn trong lúc làm việc / di chuyển</option>
              <option value="PROPERTY_DAMAGE">Hư hỏng tài sản ngoài ý muốn</option>
              <option value="DISPUTE">Tranh chấp / Khách không thanh toán</option>
            </select>
            <input
              type="number"
              value={claimForm.claimAmount}
              onChange={(e) => setClaimForm({ ...claimForm, claimAmount: e.target.value })}
              placeholder="Số tiền đề xuất hỗ trợ (VNĐ)"
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-gray-50"
            />
            <textarea
              rows={3}
              required
              value={claimForm.description}
              onChange={(e) => setClaimForm({ ...claimForm, description: e.target.value })}
              placeholder="Mô tả chi tiết tình huống sự cố..."
              className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-gray-50"
            />
            <button
              type="submit"
              disabled={submittingClaim}
              className="w-full py-3 bg-orange-500 text-white rounded-xl font-bold text-xs hover:bg-orange-600 disabled:opacity-50"
            >
              {submittingClaim ? 'Đang gửi...' : 'Gửi hồ sơ bảo hiểm'}
            </button>
          </form>

          {claims.length > 0 && (
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-gray-600 uppercase">Lịch sử yêu cầu bảo hiểm</h4>
              {claims.map((c) => (
                <div key={c.id} className="bg-white rounded-2xl p-3.5 border border-gray-100 text-xs space-y-1">
                  <div className="flex justify-between font-bold">
                    <span className="text-gray-800">{c.claim_code} • {c.incident_type}</span>
                    <span className="text-green-700">{c.status}</span>
                  </div>
                  <p className="text-gray-500">{c.description}</p>
                  {c.approved_amount > 0 && (
                    <p className="text-emerald-700 font-semibold">Đã duyệt: {formatVnd(c.approved_amount)}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
