import { NOTE_ENVS, NOTE_LABEL, releaseNoteHref, type NoteEnv } from "../server/release-note";

// 158 AC-7: the release note downloads, PROD and UAT. A download is a read, so it's a plain link, not a chat write.
// One that isn't offered yet stays visible, disabled, with its reason read out (aria-describedby).
export function ReleaseNoteExport({ releaseId, refusals }: { releaseId: string; refusals: Record<NoteEnv, string | null> }) {
  return (
    <div className="actions rel-export" role="group" aria-label="Export release note">
      <span className="muted" aria-hidden="true">Export release note</span>
      {NOTE_ENVS.map((env) => {
        const why = refusals[env];
        const label = `${NOTE_LABEL[env]} .docx`;
        if (why) return <button key={env} className="btn sm" type="button" disabled aria-describedby={`rel-note-why-${env}`}>{label}</button>;
        return <a key={env} className="btn sm" href={releaseNoteHref(releaseId, env)} download aria-label={`Download the ${NOTE_LABEL[env]} release note (.docx)`}>{label}</a>;
      })}
      {NOTE_ENVS.map((env) => refusals[env] && <span key={env} id={`rel-note-why-${env}`} className="muted rel-why">{refusals[env]}</span>)}
    </div>
  );
}
