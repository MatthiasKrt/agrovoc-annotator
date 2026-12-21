import type { Doc } from "./annotations";
import { useI18n } from "./i18n";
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
  const { t } = useI18n();
  const index = list.findIndex((d) => d.id === current.id);
  const done = list.filter((d) => d.done).length;
  const next = nextOpen(list, current);

  return (
    <nav className="listbar" aria-label={t.list}>
      <strong>{current.list}</strong>
      <button disabled={index === 0} onClick={() => onShow(list[index - 1])}>{t.previous}</button>
      <span>{t.position(index + 1, list.length)}</span>
      <button disabled={index === list.length - 1} onClick={() => onShow(list[index + 1])}>{t.next}</button>
      {current.done ? (
        <button onClick={() => onDone(false)}>{t.reopen}</button>
      ) : (
        <button
          className="primary"
          onClick={() => {
            onDone(true);
            if (next) onShow(next);
          }}
        >
          {next ? t.doneNext : t.done}
        </button>
      )}
      <progress value={done} max={list.length} aria-label={t.finishedTexts} />
      <span>{t.progress(done, list.length)}</span>
      <span className="spacer" />
      <button onClick={onExport}>{t.exportList}</button>
      <button onClick={onExportMinimal}>{t.exportListMinimal}</button>
      <button onClick={onDelete}>{t.deleteList}</button>
    </nav>
  );
}
