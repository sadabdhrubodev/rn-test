const MODULES = [
  { title: 'Users', desc: 'Mobile app accounts and status.' },
  { title: 'Devices', desc: 'FCM tokens per user.' },
  { title: 'Schedules', desc: 'Scheduled notifications queue.' },
  { title: 'Notify', desc: 'Send an instant push.' },
];

export default function DashboardPage() {
  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Welcome</h1>
      <p className="mb-6 text-gray-600">
        Auth is live. Module management lands here next — pick a section from the sidebar when
        ready.
      </p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
        {MODULES.map((m) => (
          <section key={m.title} className="rounded-xl border border-gray-200 bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="m-0 text-base font-semibold">{m.title}</h2>
              <em className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-500 not-italic">
                soon
              </em>
            </div>
            <p className="m-0 text-sm text-gray-600">{m.desc}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
