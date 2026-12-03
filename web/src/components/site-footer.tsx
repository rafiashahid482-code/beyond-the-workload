export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-rule bg-paper-deep/60">
      <div className="page grid gap-6 py-10 text-sm sm:grid-cols-[2fr_1fr]">
        <div className="max-w-md space-y-2">
          <p className="font-serif text-xl text-ink">Beyond the Workload</p>
          <p className="leading-relaxed text-ink-soft">A student research project at Rutgers University–New Brunswick by Syeda Rafia Shahid, Joshua Kim, Sami Karvan and Nitza Quezada. Not sponsored or endorsed by the university.</p>
        </div>
        <div className="space-y-2 text-ink-soft sm:text-right">
          <p>Anonymous. No names, NetIDs or accounts.</p>
          <p><a href="/admin" className="hover:text-ink">Research team</a></p>
        </div>
      </div>
      <div className="page border-t border-rule py-4 text-xs text-ink-faint">If you are in crisis in the U.S., call or text 988. Rutgers students can also reach Counseling, ADAP and Psychiatric Services (CAPS).</div>
    </footer>
  );
}
