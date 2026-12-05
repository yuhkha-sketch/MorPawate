interface SummaryStatsProps {
  total: number;
  pending: number;
  answered: number;
  isDoctorMode?: boolean;
  privateCount?: number;
}

export function SummaryStats({
  total,
  pending,
  answered,
  isDoctorMode = false,
  privateCount = 0,
}: SummaryStatsProps) {
  return (
    <section
      aria-label="สรุปจำนวนคำถาม"
      className={`bg-white border border-[#E8E3D9] rounded-2xl grid divide-x divide-[#ECE7DE] ${
        isDoctorMode ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'
      }`}
    >
      <div className="px-4 py-4 sm:px-6 sm:py-5 text-center sm:text-left">
        <p className="text-xs sm:text-sm text-[#5F6862]">ทั้งหมด</p>
        <p className="mt-1 text-2xl sm:text-3xl font-semibold text-[#232B27] tabular-nums">
          {total}
        </p>
      </div>

      <div className="px-4 py-4 sm:px-6 sm:py-5 text-center sm:text-left">
        <p className="text-xs sm:text-sm text-[#5F6862]">รอคำตอบ</p>
        <p className="mt-1 text-2xl sm:text-3xl font-semibold text-[#B47B38] tabular-nums">
          {pending}
        </p>
      </div>

      <div
        className={`px-4 py-4 sm:px-6 sm:py-5 text-center sm:text-left ${
          isDoctorMode ? 'border-t sm:border-t-0 border-[#ECE7DE]' : ''
        }`}
      >
        <p className="text-xs sm:text-sm text-[#5F6862]">ตอบแล้ว</p>
        <p className="mt-1 text-2xl sm:text-3xl font-semibold text-[#3D6B59] tabular-nums">
          {answered}
        </p>
      </div>

      {isDoctorMode && (
        <div className="px-4 py-4 sm:px-6 sm:py-5 text-center sm:text-left border-t sm:border-t-0 border-[#ECE7DE]">
          <p className="text-xs sm:text-sm text-[#5F6862]">ส่วนตัวถึงคุณหมอ</p>
          <p className="mt-1 text-2xl sm:text-3xl font-semibold text-[#3D6B59] tabular-nums">
            {privateCount}
          </p>
        </div>
      )}
    </section>
  );
}
