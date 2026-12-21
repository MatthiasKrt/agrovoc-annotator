import type { Doc } from "./annotations";
import { nextOpen } from "./lists";

interface Props {
  list: Doc[];
  current: Doc;
  onShow: (doc: Doc) => void;
  onDone: (done: boolean) => void;
  onExport: () => void;
  onExportMinimal: () => void;
  onDelete: () => void;
}

export function ListBar({ list, current, onShow, onDone, onExport, onExportMinimal, onDelete }: Props) {
  const index = list.findIndex((d) => d.id === current.id);
  const done = list.filter((d) => d.done).length;
  const next = nextOpen(list, current);

  return (
    <nav className="listbar" aria-label="List">
      <strong>{current.list}</strong>
      <button disabled={index === 0} onClick={() => onShow(list[index - 1])}>Previous</button>
      <span>{index + 1} of {list.length}</span>
      <button disabled={index === list.length - 1} onClick={() => onShow(list[index + 1])}>Next</button>
      {current.done ? (
        <button onClick={() => onDone(false)}>Reopen</button>
      ) : (
        <button
          className="primary"
          onClick={() => {
            onDone(true);
            if (next) onShow(next);
          }}
        >
          {next ? "Done, next" : "Done"}
        </button>
      )}
      <progress value={done} max={list.length} aria-label="Finished texts" />
      <span>{done === list.length ? "All done" : `${done} done`}</span>
      <span className="spacer" />
      <button onClick={onExport}>Export list</button>
      <button onClick={onExportMinimal}>Export list (minimal)</button>
      <button onClick={onDelete}>Delete list</button>
    </nav>
  );
}
